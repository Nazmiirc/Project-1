import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { requireRole } from "@/lib/guards";
import { db } from "@/lib/db";
import { accounts, users } from "@/lib/db/schema";
import { resetPasswordSchema } from "@/lib/validators/admin";

export async function POST(request, { params }) {
  const authResult = await requireRole(["admin", "super_admin"]);
  if (authResult.error) return authResult.error;

  const { id } = await params;

  try {
    const body = await request.json();
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Password tidak valid." },
        { status: 400 }
      );
    }

    const [target] = await db.select().from(users).where(eq(users.id, id)).limit(1);
    if (!target) {
      return NextResponse.json({ error: "Karyawan tidak ditemukan." }, { status: 404 });
    }

    const hashed = await hashPassword(parsed.data.new_password);
    await db
      .update(accounts)
      .set({ password: hashed, updatedAt: new Date() })
      .where(and(eq(accounts.userId, id), eq(accounts.providerId, "credential")));

    return NextResponse.json({ message: `Password untuk ${target.name} berhasil direset.` });
  } catch (err) {
    console.error("Reset password error:", err);
    return NextResponse.json({ error: "Gagal mereset password." }, { status: 500 });
  }
}
