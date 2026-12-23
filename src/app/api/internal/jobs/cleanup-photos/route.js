import { NextResponse } from "next/server";
import { and, isNotNull, lt, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { attendances } from "@/lib/db/schema";
import { getSystemSettings } from "@/lib/settings";
import { deletePrivatePhoto } from "@/lib/r2";

export async function POST(request) {
  const secret = request.headers.get("x-cron-secret") || request.headers.get("authorization")?.replace("Bearer ", "");
  if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const settings = await getSystemSettings();
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - settings.photoRetentionMonths);

  const expiredRows = await db
    .select({ id: attendances.id, clockInPhotoPath: attendances.clockInPhotoPath })
    .from(attendances)
    .where(and(isNotNull(attendances.clockInPhotoPath), lt(attendances.createdAt, cutoff)))
    .limit(500);

  const deletedIds = [];
  for (const row of expiredRows) {
    try {
      await deletePrivatePhoto(row.clockInPhotoPath);
      deletedIds.push(row.id);
    } catch (err) {
      console.error(`Failed deleting R2 photo for attendance ${row.id}:`, err);
    }
  }

  if (deletedIds.length > 0) {
    await db
      .update(attendances)
      .set({ clockInPhotoPath: null, updatedAt: new Date() })
      .where(inArray(attendances.id, deletedIds));
  }

  return NextResponse.json({
    retention_months: settings.photoRetentionMonths,
    cleaned_count: deletedIds.length,
  });
}
