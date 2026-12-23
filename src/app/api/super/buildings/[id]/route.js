import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { requireRole } from "@/lib/guards";
import { db } from "@/lib/db";
import { buildings } from "@/lib/db/schema";
import { buildingSchema } from "@/lib/validators/admin";

export async function PATCH(request, { params }) {
  const authResult = await requireRole(["super_admin"]);
  if (authResult.error) return authResult.error;

  const { id } = await params;

  try {
    const body = await request.json();
    const parsed = buildingSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const updateValues = { updatedAt: new Date() };
    if (d.name !== undefined) updateValues.name = d.name;
    if (d.latitude !== undefined) updateValues.latitude = d.latitude;
    if (d.longitude !== undefined) updateValues.longitude = d.longitude;
    if (d.radius_meters !== undefined) updateValues.radiusMeters = d.radius_meters;
    if (d.qr_enabled !== undefined) updateValues.qrEnabled = d.qr_enabled;
    if (d.qr_refresh_seconds !== undefined) updateValues.qrRefreshSeconds = d.qr_refresh_seconds;

    const [updated] = await db
      .update(buildings)
      .set(updateValues)
      .where(eq(buildings.id, Number(id)))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Gedung tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json({ building: updated });
  } catch (err) {
    return NextResponse.json({ error: err?.message || "Gagal memperbarui gedung." }, { status: 400 });
  }
}

export async function DELETE(_request, { params }) {
  const authResult = await requireRole(["super_admin"]);
  if (authResult.error) return authResult.error;

  const { id } = await params;
  try {
    await db.delete(buildings).where(eq(buildings.id, Number(id)));
    return NextResponse.json({ message: "Gedung dihapus." });
  } catch {
    return NextResponse.json(
      { error: "Gedung masih digunakan oleh divisi atau karyawan." },
      { status: 409 }
    );
  }
}
