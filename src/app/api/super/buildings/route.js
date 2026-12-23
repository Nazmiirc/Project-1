import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { requireRole } from "@/lib/guards";
import { db } from "@/lib/db";
import { buildings } from "@/lib/db/schema";
import { generateQrSecret } from "@/lib/totp";
import { buildingSchema } from "@/lib/validators/admin";

export async function GET() {
  const authResult = await requireRole(["super_admin"]);
  if (authResult.error) return authResult.error;

  const rows = await db
    .select({
      id: buildings.id,
      name: buildings.name,
      latitude: buildings.latitude,
      longitude: buildings.longitude,
      radiusMeters: buildings.radiusMeters,
      qrEnabled: buildings.qrEnabled,
      qrRefreshSeconds: buildings.qrRefreshSeconds,
      createdAt: buildings.createdAt,
    })
    .from(buildings)
    .orderBy(asc(buildings.name));

  return NextResponse.json({ data: rows });
}

export async function POST(request) {
  const authResult = await requireRole(["super_admin"]);
  if (authResult.error) return authResult.error;

  try {
    const body = await request.json();
    const parsed = buildingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data gedung tidak valid." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const [created] = await db
      .insert(buildings)
      .values({
        name: d.name,
        latitude: d.latitude,
        longitude: d.longitude,
        radiusMeters: d.radius_meters,
        qrEnabled: d.qr_enabled,
        qrSecretKey: generateQrSecret(),
        qrRefreshSeconds: d.qr_refresh_seconds,
      })
      .returning();

    return NextResponse.json({ building: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Gagal membuat gedung." },
      { status: 400 }
    );
  }
}
