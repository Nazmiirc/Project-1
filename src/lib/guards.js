import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { getAuth } from "./auth.js";
import { db } from "./db/index.js";
import { users } from "./db/schema.js";

/**
 * Validate session directly against database and ensure user is active.
 * @returns {Promise<{ user: object, session: object } | { error: NextResponse }>}
 */
export async function requireAuth() {
  try {
    const reqHeaders = await headers();
    const sessionData = await getAuth().api.getSession({ headers: reqHeaders });
    if (!sessionData || !sessionData.user) {
      return {
        error: NextResponse.json({ error: "Unauthorized. Silakan login kembali." }, { status: 401 }),
      };
    }

    const [dbUser] = await db
      .select()
      .from(users)
      .where(eq(users.id, sessionData.user.id))
      .limit(1);

    if (!dbUser || !dbUser.isActive) {
      return {
        error: NextResponse.json({ error: "Akun tidak aktif atau tidak ditemukan." }, { status: 403 }),
      };
    }

    return { user: dbUser, session: sessionData.session };
  } catch (err) {
    console.error("Auth guard error:", err);
    return {
      error: NextResponse.json({ error: "Gagal memverifikasi sesi." }, { status: 401 }),
    };
  }
}

/**
 * Require one of the allowed roles (always re-validates against DB).
 * @param {string[]} allowedRoles
 * @returns {Promise<{ user: object, session: object } | { error: NextResponse }>}
 */
export async function requireRole(allowedRoles) {
  const result = await requireAuth();
  if (result.error) return result;
  if (!allowedRoles.includes(result.user.role)) {
    return {
      error: NextResponse.json({ error: "Forbidden. Hak akses tidak mencukupi." }, { status: 403 }),
    };
  }
  return result;
}
