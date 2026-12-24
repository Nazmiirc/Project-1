import { NextResponse } from "next/server";

/**
 * Next.js 16 proxy.js (replaces middleware.js).
 * Adds security headers and performs fast cookie presence check for protected UI routes.
 * Note: Every API route handler still validates session & role directly against DB via requireRole().
 */
export function proxy(request) {
  const { pathname } = request.nextUrl;

  const response = NextResponse.next();
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

  // Skip public & API routes (APIs enforce their own DB-backed auth)
  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/icons/") ||
    pathname === "/manifest.json" ||
    pathname === "/login" ||
    pathname === "/register"
  ) {
    return response;
  }

  // Better Auth session cookie check for fast UI redirect
  const hasSessionCookie =
    request.cookies.has("better-auth.session_token") ||
    request.cookies.has("__Secure-better-auth.session_token");

  if (!hasSessionCookie) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
