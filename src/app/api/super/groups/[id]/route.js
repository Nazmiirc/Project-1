import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { requireRole } from "@/lib/guards";
import { db } from "@/lib/db";
import { groups } from "@/lib/db/schema";
import { groupSchema } from "@/lib/validators/admin";

export async function PATCH(request, { params }) {
  const authResult = await requireRole(["super_admin"]);
  if (authResult.error) return authResult.error;

  const { id } = await params;
  const body = await request.json();
  const parsed = groupSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Input tidak valid." }, { status: 400 });
  }

  const updateValues = { updatedAt: new Date() };
  if (parsed.data.name !== undefined) updateValues.name = parsed.data.name;
  if (parsed.data.division_id !== undefined) updateValues.divisionId = parsed.data.division_id;

  const [updated] = await db
    .update(groups)
    .set(updateValues)
    .where(eq(groups.id, Number(id)))
    .returning();

  if (!updated) return NextResponse.json({ error: "Group tidak ditemukan." }, { status: 404 });
  return NextResponse.json({ group: updated });
}

export async function DELETE(_request, { params }) {
  const authResult = await requireRole(["super_admin"]);
  if (authResult.error) return authResult.error;

  const { id } = await params;
  try {
    await db.delete(groups).where(eq(groups.id, Number(id)));
    return NextResponse.json({ message: "Group dihapus." });
  } catch {
    return NextResponse.json({ error: "Group masih digunakan karyawan." }, { status: 409 });
  }
}
