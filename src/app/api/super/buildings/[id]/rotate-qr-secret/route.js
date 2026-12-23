import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { requireRole } from "@/lib/guards";
import { db } from "@/lib/db";
import { buildings } from "@/lib/db/schema";
import { generateQrSecret } from "@/lib/totp";

export async function POST(_request, { params }) {
  const authResult = await requireRole(["super_admin"]);
  if (authResult.error) return authResult.error;

  const { id } = await params;
  const [updated] = await db
    .update(buildings)
    .set({ qrSecretKey: generateQrSecret(), updatedAt: new Date() })
    .where(eq(buildings.id, Number(id)))
    .returning({ id: buildings.id, name: buildings.name });

  if (!updated) {
    return NextResponse.json({ error: "Gedung tidak ditemukan." }, { status: 404 });
  }

  return NextResponse.json({ message: `QR secret untuk ${updated.name} berhasil dirotasi.` });
}
