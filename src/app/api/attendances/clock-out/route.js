import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { requireAuth } from "@/lib/guards";
import { db } from "@/lib/db";
import { attendances } from "@/lib/db/schema";
import { computeWorkDuration } from "@/lib/time";
import { clockOutSchema } from "@/lib/validators/attendance";

export async function POST(request) {
  const authResult = await requireAuth();
  if (authResult.error) return authResult.error;

  const { user } = authResult;

  try {
    const body = await request.json().catch(() => ({}));
    const parsed = clockOutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Payload clock-out tidak valid." }, { status: 400 });
    }

    const serverNow = new Date();

    const [openSession] = await db
      .select()
      .from(attendances)
      .where(and(eq(attendances.userId, user.id), eq(attendances.status, "OPEN")))
      .orderBy(desc(attendances.clockInAt))
      .limit(1);

    if (!openSession) {
      return NextResponse.json(
        { error: "Tidak ada sesi aktif (OPEN) untuk di-clock-out." },
        { status: 404 }
      );
    }

    const targetClockOutAt = new Date(openSession.targetClockOutAt);
    if (serverNow.getTime() < targetClockOutAt.getTime()) {
      const remainingMinutes = Math.ceil((targetClockOutAt.getTime() - serverNow.getTime()) / 60000);
      return NextResponse.json(
        {
          error: `Belum genap durasi wajib kerja. Sisa waktu: ${remainingMinutes} menit. Jika darurat pulang cepat, hubungi Admin.`,
        },
        { status: 403 }
      );
    }

    const requiredMinutes = user.workDurationMinutes || 540;
    const { durationMinutes, overtimeMinutes } = computeWorkDuration(
      new Date(openSession.clockInAt),
      serverNow,
      requiredMinutes
    );

    const [updated] = await db
      .update(attendances)
      .set({
        status: "PRESENT",
        clockOutAt: serverNow,
        durationMinutes,
        overtimeMinutes,
        clockOutLat: parsed.data.lat ?? null,
        clockOutLng: parsed.data.lng ?? null,
        updatedAt: serverNow,
      })
      .where(and(eq(attendances.id, openSession.id), eq(attendances.status, "OPEN")))
      .returning();

    return NextResponse.json({
      session: updated,
      server_now: serverNow.toISOString(),
    });
  } catch (err) {
    console.error("Clock-out error:", err);
    return NextResponse.json({ error: "Gagal melakukan clock-out." }, { status: 500 });
  }
}
