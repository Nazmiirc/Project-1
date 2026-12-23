import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { requireRole } from "@/lib/guards";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { updateEmployeeSchema } from "@/lib/validators/admin";

export async function GET(_request, { params }) {
  const authResult = await requireRole(["admin", "super_admin"]);
  if (authResult.error) return authResult.error;

  const { id } = await params;
  const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!user) {
    return NextResponse.json({ error: "Karyawan tidak ditemukan." }, { status: 404 });
  }
  return NextResponse.json({ user });
}

export async function PATCH(request, { params }) {
  const authResult = await requireRole(["admin", "super_admin"]);
  if (authResult.error) return authResult.error;
  const actor = authResult.user;

  const { id } = await params;

  try {
    const body = await request.json();
    const parsed = updateEmployeeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const updateValues = { updatedAt: new Date() };

    if (d.role !== undefined) {
      if (actor.role !== "super_admin") {
        return NextResponse.json(
          { error: "Hanya super admin yang boleh mengubah role akun." },
          { status: 403 }
        );
      }

      const [target] = await db
        .select({ role: users.role })
        .from(users)
        .where(eq(users.id, id))
        .limit(1);

      if (!target) {
        return NextResponse.json({ error: "Karyawan tidak ditemukan." }, { status: 404 });
      }

      if (actor.id === id && d.role !== target.role) {
        return NextResponse.json(
          { error: "Akun tidak boleh mengubah role dirinya sendiri." },
          { status: 403 }
        );
      }

      if (target.role === "super_admin" && d.role !== "super_admin") {
        const superAdmins = await db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.role, "super_admin"));
        if (superAdmins.length <= 1) {
          return NextResponse.json(
            { error: "Role tidak boleh diubah: masih hanya satu super admin." },
            { status: 400 }
          );
        }
      }

      updateValues.role = d.role;
    }

    if (d.job_role_id !== undefined && actor.role !== "super_admin") {
      return NextResponse.json(
        { error: "Hanya super admin yang boleh mengubah jabatan." },
        { status: 403 }
      );
    }

    if (d.name !== undefined) updateValues.name = d.name;
    if (d.email !== undefined) updateValues.email = d.email;
    if (d.nip !== undefined) {
      updateValues.nip = d.nip;
      updateValues.username = d.nip;
    }
    if (d.job_role_id !== undefined) updateValues.jobRoleId = d.job_role_id;
    if (d.work_duration_minutes !== undefined) {
      updateValues.workDurationMinutes = d.work_duration_minutes;
    }
    if (d.is_active !== undefined) updateValues.isActive = d.is_active;

    const [updated] = await db
      .update(users)
      .set(updateValues)
      .where(eq(users.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Karyawan tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("Update employee error:", err);
    return NextResponse.json({ error: "Gagal memperbarui data karyawan." }, { status: 500 });
  }
}
