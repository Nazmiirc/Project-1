import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { requireRole } from "@/lib/guards";
import { db } from "@/lib/db";
import { attendances, users } from "@/lib/db/schema";
import { writeAuditLog } from "@/lib/audit";
import { computeWorkDuration } from "@/lib/time";
import { overrideClockOutSchema } from "@/lib/validators/admin";

export async function POST(request, { params }) {
  const authResult = await requireRole(["admin", "super_admin"]);
  if (authResult.error) return authResult.error;

  const { user: actor } = authResult;
  const { id } = await params;
  const attendanceId = Number(id);

  try {
    const body = await request.json();
    const parsed = overrideClockOutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input override tidak valid." },
        { status: 400 }
      );
    }

    const updated = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(attendances)
        .where(eq(attendances.id, attendanceId))
        .limit(1);

      if (!existing) return null;

      const [targetUser] = await tx
        .select()
        .from(users)
        .where(eq(users.id, existing.userId))
        .limit(1);

      const clockOutAt = parsed.data.clock_out_at
        ? new Date(parsed.data.clock_out_at)
        : new Date();

      let durationMinutes = existing.durationMinutes;
      let overtimeMinutes = existing.overtimeMinutes;
      if (existing.clockInAt) {
        const calc = computeWorkDuration(
          new Date(existing.clockInAt),
          clockOutAt,
          targetUser?.workDurationMinutes || 540
        );
        durationMinutes = calc.durationMinutes;
        overtimeMinutes = calc.overtimeMinutes;
      }

      const [saved] = await tx
        .update(attendances)
        .set({
          status: parsed.data.status,
          clockOutAt,
          durationMinutes,
          overtimeMinutes,
          inputSource: "admin_override",
          adminNote: parsed.data.reason,
          updatedAt: new Date(),
        })
        .where(eq(attendances.id, attendanceId))
        .returning();

      await writeAuditLog(tx, {
        attendanceId,
        actorUserId: actor.id,
        action: "OVERRIDE_CLOCK_OUT",
        beforeJson: existing,
        afterJson: saved,
        reason: parsed.data.reason,
      });

      return saved;
    });

    if (!updated) {
      return NextResponse.json({ error: "Data absensi tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ attendance: updated });
  } catch (err) {
    console.error("Override clock-out error:", err);
    return NextResponse.json({ error: "Gagal melakukan override clock-out." }, { status: 500 });
  }
}
