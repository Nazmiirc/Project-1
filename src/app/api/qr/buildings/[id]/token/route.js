import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { requireRole } from "@/lib/guards";
import { db } from "@/lib/db";
import { buildings } from "@/lib/db/schema";
import { generateBuildingQrToken } from "@/lib/totp";

export async function GET(_request, { params }) {
  const authResult = await requireRole(["super_admin"]);
  if (authResult.error) return authResult.error;

  const { id } = await params;
  const [building] = await db
    .select()
    .from(buildings)
    .where(eq(buildings.id, Number(id)))
    .limit(1);

  if (!building) {
    return NextResponse.json({ error: "Gedung tidak ditemukan." }, { status: 404 });
  }

  if (!building.qrEnabled) {
    return NextResponse.json(
      { error: "Fitur QR Dinamis belum diaktifkan untuk gedung ini.", qr_enabled: false },
      { status: 400 }
    );
  }

  const qr = generateBuildingQrToken(
    building.id,
    building.qrSecretKey,
    building.qrRefreshSeconds
  );

  return NextResponse.json({
    building_id: building.id,
    building_name: building.name,
    refresh_seconds: building.qrRefreshSeconds,
    ...qr,
  });
}
