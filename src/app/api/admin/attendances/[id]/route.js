import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { requireRole } from "@/lib/guards";
import { db } from "@/lib/db";
import { attendanceAuditLogs, attendances, buildings, divisions, groups, users } from "@/lib/db/schema";
import { writeAuditLog } from "@/lib/audit";
import { computeWorkDuration } from "@/lib/time";
import { editAttendanceSchema } from "@/lib/validators/admin";

export async function GET(_request, { params }) {
  const authResult = await requireRole(["admin", "super_admin"]);
  if (authResult.error) return authResult.error;

  const { id } = await params;
  const attendanceId = Number(id);

  const [record] = await db
    .select({
      attendance: attendances,
      user: {
        id: users.id,
        nip: users.nip,
        name: users.name,
        email: users.email,
        workDurationMinutes: users.workDurationMinutes,
      },
      buildingName: buildings.name,
      divisionName: divisions.name,
      groupName: groups.name,
    })
    .from(attendances)
    .innerJoin(users, eq(attendances.userId, users.id))
    .leftJoin(buildings, eq(users.buildingId, buildings.id))
    .leftJoin(divisions, eq(users.divisionId, divisions.id))
    .leftJoin(groups, eq(users.groupId, groups.id))
    .where(eq(attendances.id, attendanceId))
    .limit(1);

  if (!record) {
    return NextResponse.json({ error: "Data absensi tidak ditemukan." }, { status: 404 });
  }

  const logs = await db
    .select({
      id: attendanceAuditLogs.id,
      action: attendanceAuditLogs.action,
      beforeJson: attendanceAuditLogs.beforeJson,
      afterJson: attendanceAuditLogs.afterJson,
      reason: attendanceAuditLogs.reason,
      createdAt: attendanceAuditLogs.createdAt,
      actorName: users.name,
      actorNip: users.nip,
    })
    .from(attendanceAuditLogs)
    .innerJoin(users, eq(attendanceAuditLogs.actorUserId, users.id))
    .where(eq(attendanceAuditLogs.attendanceId, attendanceId))
    .orderBy(desc(attendanceAuditLogs.createdAt));

  return NextResponse.json({ ...record, audit_logs: logs });
}

export async function PATCH(request, { params }) {
  const authResult = await requireRole(["admin", "super_admin"]);
  if (authResult.error) return authResult.error;

  const { user: actor } = authResult;
  const { id } = await params;
  const attendanceId = Number(id);

  try {
    const body = await request.json();
    const parsed = editAttendanceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input koreksi tidak valid." },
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

      const newClockIn =
        parsed.data.clock_in_at !== undefined
          ? parsed.data.clock_in_at
            ? new Date(parsed.data.clock_in_at)
            : null
          : existing.clockInAt;

      const newClockOut =
        parsed.data.clock_out_at !== undefined
          ? parsed.data.clock_out_at
            ? new Date(parsed.data.clock_out_at)
            : null
          : existing.clockOutAt;

      let durationMinutes = existing.durationMinutes;
      let overtimeMinutes = existing.overtimeMinutes;

      if (newClockIn && newClockOut) {
        const calc = computeWorkDuration(
          new Date(newClockIn),
          new Date(newClockOut),
          targetUser?.workDurationMinutes || 540
        );
        durationMinutes = calc.durationMinutes;
        overtimeMinutes = calc.overtimeMinutes;
      }

      const [saved] = await tx
        .update(attendances)
        .set({
          clockInAt: newClockIn,
          clockOutAt: newClockOut,
          status: parsed.data.status || existing.status,
          durationMinutes,
          overtimeMinutes,
          inputSource: "admin_override",
          adminNote: parsed.data.admin_note ?? parsed.data.reason,
          updatedAt: new Date(),
        })
        .where(eq(attendances.id, attendanceId))
        .returning();

      await writeAuditLog(tx, {
        attendanceId,
        actorUserId: actor.id,
        action: "EDIT_TIME",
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
    console.error("Edit attendance error:", err);
    return NextResponse.json({ error: "Gagal memperbarui absensi." }, { status: 500 });
  }
}
