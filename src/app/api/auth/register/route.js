import { NextResponse } from "next/server";
import { eq, or } from "drizzle-orm";
import { getAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { registerSchema } from "@/lib/validators/admin";

export async function POST(request) {
  const body = await request.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Input tidak valid." },
      { status: 400 }
    );
  }

  const { nip, name, email, password } = parsed.data;

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(or(eq(users.nip, nip), eq(users.email, email)))
    .limit(1);

  if (existing.length > 0) {
    return NextResponse.json(
      { error: "NIP atau email sudah terdaftar. Silakan login." },
      { status: 409 }
    );
  }

  try {
    const created = await getAuth().api.signUpEmail({
      body: {
        name,
        email,
        password,
        username: nip,
        nip,
        role: "employee",
        workDurationMinutes: 540,
        isActive: true,
      },
    });

    return NextResponse.json({ user: created.user }, { status: 201 });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Gagal mendaftar. Pastikan NIP dan email belum dipakai." },
      { status: 400 }
    );
  }
}