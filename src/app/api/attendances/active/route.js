import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { requireAuth } from "@/lib/guards";
import { db } from "@/lib/db";
import { attendances, buildings, divisions, groups } from "@/lib/db/schema";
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

  let building = null;
  if (user.buildingId) {
    const [b] = await db.select().from(buildings).where(eq(buildings.id, user.buildingId)).limit(1);
    building = b || null;
  }

  let division = null;
  if (user.divisionId) {
    const [d] = await db.select().from(divisions).where(eq(divisions.id, user.divisionId)).limit(1);
    division = d || null;
  }

  let group = null;
  if (user.groupId) {
    const [g] = await db.select().from(groups).where(eq(groups.id, user.groupId)).limit(1);
    group = g || null;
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

  const qrActiveForUser =
    settings.globalQrMode !== "off" && Boolean(building?.qrEnabled);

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
      building: building ? { id: building.id, name: building.name } : null,
      division: division ? { id: division.id, name: division.name } : null,
      group: group ? { id: group.id, name: group.name } : null,
    },
    active_session: openSession || null,
    today_record: todayRecord || null,
    remaining_seconds: remainingSeconds,
    can_clock_out: canClockOut,
    is_stale: isStale,
    qr_mode: qrActiveForUser ? settings.globalQrMode : "off",
  });
}
