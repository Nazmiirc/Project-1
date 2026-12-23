import { NextResponse } from "next/server";
import { and, asc, eq, gte, lte } from "drizzle-orm";
import { requireRole } from "@/lib/guards";
import { db } from "@/lib/db";
import { attendances, buildings, divisions, groups, users } from "@/lib/db/schema";
import { getSystemSettings } from "@/lib/settings";
import { buildAttendanceWorkbookBuffer } from "@/lib/excel";
import { toWibDateString } from "@/lib/time";

export async function GET(request) {
  const authResult = await requireRole(["admin", "super_admin"]);
  if (authResult.error) return authResult.error;

  const { searchParams } = new URL(request.url);
  const today = toWibDateString(new Date());
  const from = searchParams.get("from") || today;
  const to = searchParams.get("to") || from;
  const buildingId = searchParams.get("building_id");
  const divisionId = searchParams.get("division_id");
  const groupId = searchParams.get("group_id");

  const settings = await getSystemSettings();

  const userConditions = [eq(users.isActive, true)];
  if (buildingId) userConditions.push(eq(users.buildingId, Number(buildingId)));
  if (divisionId) userConditions.push(eq(users.divisionId, Number(divisionId)));
  if (groupId) userConditions.push(eq(users.groupId, Number(groupId)));

  const employeeRows = await db
    .select({
      id: users.id,
      nip: users.nip,
      name: users.name,
      buildingName: buildings.name,
      divisionName: divisions.name,
      groupName: groups.name,
    })
    .from(users)
    .leftJoin(buildings, eq(users.buildingId, buildings.id))
    .leftJoin(divisions, eq(users.divisionId, divisions.id))
    .leftJoin(groups, eq(users.groupId, groups.id))
    .where(and(...userConditions))
    .orderBy(asc(users.name));

  const logConditions = [
    gte(attendances.attendanceDate, from),
    lte(attendances.attendanceDate, to),
  ];
  if (buildingId) logConditions.push(eq(users.buildingId, Number(buildingId)));
  if (divisionId) logConditions.push(eq(users.divisionId, Number(divisionId)));
  if (groupId) logConditions.push(eq(users.groupId, Number(groupId)));

  const logRows = await db
    .select({
      id: attendances.id,
      userId: attendances.userId,
      attendanceDate: attendances.attendanceDate,
      status: attendances.status,
      clockInAt: attendances.clockInAt,
      clockOutAt: attendances.clockOutAt,
      durationMinutes: attendances.durationMinutes,
      overtimeMinutes: attendances.overtimeMinutes,
      clockInLat: attendances.clockInLat,
      clockInLng: attendances.clockInLng,
      clockInDevice: attendances.clockInDevice,
      clockInMethod: attendances.clockInMethod,
      inputSource: attendances.inputSource,
      adminNote: attendances.adminNote,
      nip: users.nip,
      name: users.name,
      buildingName: buildings.name,
      divisionName: divisions.name,
      groupName: groups.name,
    })
    .from(attendances)
    .innerJoin(users, eq(attendances.userId, users.id))
    .leftJoin(buildings, eq(users.buildingId, buildings.id))
    .leftJoin(divisions, eq(users.divisionId, divisions.id))
    .leftJoin(groups, eq(users.groupId, groups.id))
    .where(and(...logConditions))
    .orderBy(asc(attendances.attendanceDate), asc(users.name));

  const buffer = await buildAttendanceWorkbookBuffer(
    employeeRows,
    logRows,
    settings.staleSessionHours
  );

  const filename = `rekap-absensi-${from}-sd-${to}.xlsx`;
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
