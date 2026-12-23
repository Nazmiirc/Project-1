import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { requireRole } from "@/lib/guards";
import { db } from "@/lib/db";
import { attendances } from "@/lib/db/schema";
import { getSignedPhotoUrl } from "@/lib/r2";

export async function GET(_request, { params }) {
  const authResult = await requireRole(["admin", "super_admin"]);
  if (authResult.error) return authResult.error;

  const { id } = await params;
  const [record] = await db
    .select({ clockInPhotoPath: attendances.clockInPhotoPath })
    .from(attendances)
    .where(eq(attendances.id, Number(id)))
    .limit(1);

  if (!record || !record.clockInPhotoPath) {
    return NextResponse.json({ error: "Foto tidak tersedia." }, { status: 404 });
  }

  try {
    const signedUrl = await getSignedPhotoUrl(record.clockInPhotoPath, 300);
    return NextResponse.json({ url: signedUrl, expires_in: 300 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Gagal membuat signed URL foto." },
      { status: 500 }
    );
  }
}
