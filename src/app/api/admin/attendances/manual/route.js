import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { requireRole } from "@/lib/guards";
import { db } from "@/lib/db";
import { attendances, users } from "@/lib/db/schema";
import { writeAuditLog } from "@/lib/audit";
import { computeWorkDuration } from "@/lib/time";
import { manualAttendanceSchema } from "@/lib/validators/admin";

export async function POST(request) {
  const authResult = await requireRole(["admin", "super_admin"]);
  if (authResult.error) return authResult.error;

  const { user: actor } = authResult;

  try {
    const body = await request.json();
    const parsed = manualAttendanceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid." },
        { status: 400 }
      );
    }

    const { user_id, attendance_date, status, clock_in_at, clock_out_at, reason } = parsed.data;

    const [targetUser] = await db.select().from(users).where(eq(users.id, user_id)).limit(1);
    if (!targetUser) {
      return NextResponse.json({ error: "Karyawan tidak ditemukan." }, { status: 404 });
    }

    const clockInDate = clock_in_at ? new Date(clock_in_at) : null;
    const clockOutDate = clock_out_at ? new Date(clock_out_at) : null;
    let durationMinutes = null;
    let overtimeMinutes = null;

    if (clockInDate && clockOutDate) {
      const calc = computeWorkDuration(
        clockInDate,
        clockOutDate,
        targetUser.workDurationMinutes || 540
      );
      durationMinutes = calc.durationMinutes;
      overtimeMinutes = calc.overtimeMinutes;
    }

    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(attendances)
        .where(
          and(eq(attendances.userId, user_id), eq(attendances.attendanceDate, attendance_date))
        )
        .limit(1);

      if (existing) {
        const [updated] = await tx
          .update(attendances)
          .set({
            status,
            clockInAt: clockInDate ?? existing.clockInAt,
            clockOutAt: clockOutDate ?? existing.clockOutAt,
            durationMinutes: durationMinutes ?? existing.durationMinutes,
            overtimeMinutes: overtimeMinutes ?? existing.overtimeMinutes,
            inputSource: "admin_override",
            adminNote: reason,
            updatedAt: new Date(),
          })
          .where(eq(attendances.id, existing.id))
          .returning();

        await writeAuditLog(tx, {
          attendanceId: updated.id,
          actorUserId: actor.id,
          action: "CREATE_STATUS",
          beforeJson: existing,
          afterJson: updated,
          reason,
        });
        return updated;
      }

      const [inserted] = await tx
        .insert(attendances)
        .values({
          userId: user_id,
          attendanceDate: attendance_date,
          status,
          clockInAt: clockInDate,
          clockOutAt: clockOutDate,
          durationMinutes,
          overtimeMinutes,
          inputSource: "admin_override",
          adminNote: reason,
        })
        .returning();

      await writeAuditLog(tx, {
        attendanceId: inserted.id,
        actorUserId: actor.id,
        action: ["SICK", "PERMIT", "ALPHA"].includes(status) ? "CREATE_STATUS" : "MANUAL_ENTRY",
        beforeJson: null,
        afterJson: inserted,
        reason,
      });

      return inserted;
    });

    return NextResponse.json({ attendance: result }, { status: 201 });
  } catch (err) {
    console.error("Manual attendance error:", err);
    return NextResponse.json({ error: "Gagal menyimpan data absensi manual." }, { status: 500 });
  }
}
