import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { requireRole } from "@/lib/guards";
import { db } from "@/lib/db";
import { attendances, buildings, divisions, groups, users } from "@/lib/db/schema";
import { getSystemSettings } from "@/lib/settings";
import { toWibDateString } from "@/lib/time";

export async function GET(request) {
  const authResult = await requireRole(["admin", "super_admin"]);
  if (authResult.error) return authResult.error;

  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date") || toWibDateString(new Date());
  const buildingId = searchParams.get("building_id");

  const settings = await getSystemSettings();
  const staleCutoff = new Date(Date.now() - settings.staleSessionHours * 3600 * 1000);

  const userConditions = [eq(users.isActive, true)];
  if (buildingId) {
    userConditions.push(eq(users.buildingId, Number(buildingId)));
  }

  const activeUsers = await db
    .select({
      id: users.id,
      nip: users.nip,
      name: users.name,
      buildingId: users.buildingId,
      divisionId: users.divisionId,
      groupId: users.groupId,
    })
    .from(users)
    .where(and(...userConditions));

  const dayAttendances = await db
    .select()
    .from(attendances)
    .where(eq(attendances.attendanceDate, date));

  // Also fetch any OPEN sessions across all dates that are stale (lupa clock-out)
  const openSessions = await db
    .select({
      id: attendances.id,
      userId: attendances.userId,
      attendanceDate: attendances.attendanceDate,
      clockInAt: attendances.clockInAt,
      targetClockOutAt: attendances.targetClockOutAt,
      clockInDevice: attendances.clockInDevice,
      userName: users.name,
      userNip: users.nip,
      buildingId: users.buildingId,
      buildingName: buildings.name,
      divisionName: divisions.name,
      groupName: groups.name,
    })
    .from(attendances)
    .innerJoin(users, eq(attendances.userId, users.id))
    .leftJoin(buildings, eq(users.buildingId, buildings.id))
    .leftJoin(divisions, eq(users.divisionId, divisions.id))
    .leftJoin(groups, eq(users.groupId, groups.id))
    .where(eq(attendances.status, "OPEN"));

  const filteredOpen = buildingId
    ? openSessions.filter((s) => s.buildingId === Number(buildingId))
    : openSessions;

  const staleAlerts = filteredOpen.filter(
    (s) => s.clockInAt && new Date(s.clockInAt).getTime() < staleCutoff.getTime()
  );

  const userIdsSet = new Set(activeUsers.map((u) => u.id));
  const dayMap = new Map();
  for (const row of dayAttendances) {
    if (userIdsSet.has(row.userId)) {
      dayMap.set(row.userId, row);
    }
  }

  let present = 0;
  let open = 0;
  let underHours = 0;
  let sick = 0;
  let permit = 0;
  let alpha = 0;
  let notClockedIn = 0;

  for (const u of activeUsers) {
    const rec = dayMap.get(u.id);
    if (!rec) {
      notClockedIn += 1;
      continue;
    }
    if (rec.status === "PRESENT") present += 1;
    else if (rec.status === "OPEN") open += 1;
    else if (rec.status === "UNDER_HOURS") underHours += 1;
    else if (rec.status === "SICK") sick += 1;
    else if (rec.status === "PERMIT") permit += 1;
    else if (rec.status === "ALPHA") alpha += 1;
  }

  return NextResponse.json({
    date,
    stale_session_hours: settings.staleSessionHours,
    summary: {
      total_employees: activeUsers.length,
      present,
      open,
      under_hours: underHours,
      sick,
      permit,
      alpha,
      not_clocked_in: notClockedIn,
      stale_open_alerts: staleAlerts.length,
    },
    stale_alerts: staleAlerts,
  });
}
