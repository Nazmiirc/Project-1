import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { requireRole } from "@/lib/guards";
import { db } from "@/lib/db";
import { divisions } from "@/lib/db/schema";
import { divisionSchema } from "@/lib/validators/admin";

export async function PATCH(request, { params }) {
  const authResult = await requireRole(["super_admin"]);
  if (authResult.error) return authResult.error;

  const { id } = await params;
  const body = await request.json();
  const parsed = divisionSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Input tidak valid." }, { status: 400 });
  }

  const updateValues = { updatedAt: new Date() };
  if (parsed.data.name !== undefined) updateValues.name = parsed.data.name;
  if (parsed.data.building_id !== undefined) updateValues.buildingId = parsed.data.building_id;

  const [updated] = await db
    .update(divisions)
    .set(updateValues)
    .where(eq(divisions.id, Number(id)))
    .returning();

  if (!updated) return NextResponse.json({ error: "Divisi tidak ditemukan." }, { status: 404 });
  return NextResponse.json({ division: updated });
}

export async function DELETE(_request, { params }) {
  const authResult = await requireRole(["super_admin"]);
  if (authResult.error) return authResult.error;

  const { id } = await params;
  try {
    await db.delete(divisions).where(eq(divisions.id, Number(id)));
    return NextResponse.json({ message: "Divisi dihapus." });
  } catch {
    return NextResponse.json({ error: "Divisi masih memiliki group atau karyawan." }, { status: 409 });
  }
}
