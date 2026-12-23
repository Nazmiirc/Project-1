import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { requireAuth } from "@/lib/guards";
import { getAuth } from "@/lib/auth";
import { changePasswordSchema } from "@/lib/validators/attendance";

export async function POST(request) {
  const authResult = await requireAuth();
  if (authResult.error) return authResult.error;

  try {
    const body = await request.json();
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const reqHeaders = await headers();
    await getAuth().api.changePassword({
      headers: reqHeaders,
      body: {
        currentPassword: parsed.data.current_password,
        newPassword: parsed.data.new_password,
        revokeOtherSessions: false,
      },
    });

    return NextResponse.json({ message: "Password berhasil diperbarui." });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Password saat ini salah atau gagal mengubah password." },
      { status: 400 }
    );
  }
}
