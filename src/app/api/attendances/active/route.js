import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { requireAuth } from "@/lib/guards";
import { db } from "@/lib/db";
import { attendances, jobRoles } from "@/lib/db/schema";
import { getSystemSettings } from "@/lib/settings";
import { toWibDateString } from "@/lib/time";

export async function GET() {
  const authResult = await requireAuth();
  if (authResult.error) return authResult.error;

  const { user } = authResult;
  const serverNow = new Date();
  const todayWib = toWibDateString(serverNow);
  const settings = await getSystemSettings();

  const [openSession] = await db
    .select()
    .from(attendances)
    .where(and(eq(attendances.userId, user.id), eq(attendances.status, "OPEN")))
    .orderBy(desc(attendances.clockInAt))
    .limit(1);

  const [todayRecord] = await db
    .select()
    .from(attendances)
    .where(and(eq(attendances.userId, user.id), eq(attendances.attendanceDate, todayWib)))
    .limit(1);

  let jobRole = null;
  if (user.jobRoleId) {
    const [r] = await db.select().from(jobRoles).where(eq(jobRoles.id, user.jobRoleId)).limit(1);
    jobRole = r || null;
  }

  let remainingSeconds = 0;
  let canClockOut = false;
  let isStale = false;

  if (openSession && openSession.targetClockOutAt) {
    const diffMs = new Date(openSession.targetClockOutAt).getTime() - serverNow.getTime();
    remainingSeconds = Math.max(0, Math.ceil(diffMs / 1000));
    canClockOut = diffMs <= 0;

    if (openSession.clockInAt) {
      const elapsedHours = (serverNow.getTime() - new Date(openSession.clockInAt).getTime()) / 3600000;
      isStale = elapsedHours >= settings.staleSessionHours;
    }
  }

  return NextResponse.json({
    server_now: serverNow.toISOString(),
    today_wib: todayWib,
    user: {
      id: user.id,
      nip: user.nip,
      name: user.name,
      email: user.email,
      role: user.role,
      work_duration_minutes: user.workDurationMinutes,
      job_role: jobRole ? { id: jobRole.id, name: jobRole.name } : null,
    },
    active_session: openSession || null,
    today_record: todayRecord || null,
    remaining_seconds: remainingSeconds,
    can_clock_out: canClockOut,
    is_stale: isStale,
    qr_mode: "off",
  });
}
