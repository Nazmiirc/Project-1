import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { requireRole } from "@/lib/guards";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";

export async function PATCH(request, { params }) {
  const authResult = await requireRole(["super_admin"]);
  if (authResult.error) return authResult.error;

  const { user: actor } = authResult;
  const { id } = await params;

  try {
    const body = await request.json();
    const updateValues = { updatedAt: new Date() };

    if (body.role !== undefined) {
      if (!["employee", "admin", "super_admin"].includes(body.role)) {
        return NextResponse.json({ error: "Role tidak valid." }, { status: 400 });
      }
      if (id === actor.id && body.role !== "super_admin") {
        return NextResponse.json(
          { error: "Tidak dapat menurunkan role akun Anda sendiri." },
          { status: 400 }
        );
      }
      updateValues.role = body.role;
    }

    if (body.is_active !== undefined) {
      if (id === actor.id && !body.is_active) {
        return NextResponse.json(
          { error: "Tidak dapat menonaktifkan akun Anda sendiri." },
          { status: 400 }
        );
      }
      updateValues.isActive = Boolean(body.is_active);
    }

    const [updated] = await db
      .update(users)
      .set(updateValues)
      .where(eq(users.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Akun tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json({ user: updated });
  } catch {
    return NextResponse.json({ error: "Gagal memperbarui role akun." }, { status: 500 });
  }
}
