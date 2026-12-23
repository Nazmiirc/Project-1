import { NextResponse } from "next/server";
import { asc, inArray, or, eq } from "drizzle-orm";
import { requireRole } from "@/lib/guards";
import { getAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";

export async function GET() {
  const authResult = await requireRole(["super_admin"]);
  if (authResult.error) return authResult.error;

  const admins = await db
    .select({
      id: users.id,
      nip: users.nip,
      name: users.name,
      email: users.email,
      role: users.role,
      isActive: users.isActive,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(inArray(users.role, ["admin", "super_admin"]))
    .orderBy(asc(users.name));

  return NextResponse.json({ data: admins });
}

export async function POST(request) {
  const authResult = await requireRole(["super_admin"]);
  if (authResult.error) return authResult.error;

  try {
    const body = await request.json();
    const { nip, name, email, password, role } = body;

    if (!nip || !name || !email || !password || !["admin", "super_admin"].includes(role)) {
      return NextResponse.json({ error: "Data akun admin tidak lengkap atau role tidak valid." }, { status: 400 });
    }

    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(or(eq(users.nip, nip), eq(users.email, email)))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json({ error: "NIP atau Email sudah terdaftar." }, { status: 409 });
    }

    const created = await getAuth().api.signUpEmail({
      body: {
        name,
        email,
        password,
        username: nip,
        nip,
        role,
        workDurationMinutes: 540,
        isActive: true,
      },
    });

    return NextResponse.json({ user: created.user }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Gagal membuat akun admin." }, { status: 500 });
  }
}
