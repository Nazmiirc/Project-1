import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { requireRole } from "@/lib/guards";
import { db } from "@/lib/db";
import { jobRoles } from "@/lib/db/schema";
import { jobRoleSchema } from "@/lib/validators/admin";

export async function PATCH(request, { params }) {
  const authResult = await requireRole(["super_admin"]);
  if (authResult.error) return authResult.error;

  const { id } = await params;
  const body = await request.json();
  const parsed = jobRoleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Nama role tidak valid." }, { status: 400 });
  }

  const [updated] = await db
    .update(jobRoles)
    .set({ name: parsed.data.name, updatedAt: new Date() })
    .where(eq(jobRoles.id, Number(id)))
    .returning();

  if (!updated) return NextResponse.json({ error: "Role tidak ditemukan." }, { status: 404 });
  return NextResponse.json({ role: updated });
}

export async function DELETE(_request, { params }) {
  const authResult = await requireRole(["super_admin"]);
  if (authResult.error) return authResult.error;

  const { id } = await params;
  await db.delete(jobRoles).where(eq(jobRoles.id, Number(id)));
  return NextResponse.json({ message: "Role dihapus." });
}
