import { NextResponse } from "next/server";
import { and, desc, eq, gte, ilike, lte, or, sql } from "drizzle-orm";
import { requireRole } from "@/lib/guards";
import { db } from "@/lib/db";
import { attendances, jobRoles, users } from "@/lib/db/schema";
import { getSystemSettings } from "@/lib/settings";
import { toWibDateString } from "@/lib/time";

export async function GET(request) {
  const authResult = await requireRole(["admin", "super_admin"]);
  if (authResult.error) return authResult.error;

  const { searchParams } = new URL(request.url);
  const today = toWibDateString(new Date());
  const from = searchParams.get("from") || today;
  const to = searchParams.get("to") || from;
  const jobRoleId = searchParams.get("job_role_id");
  const status = searchParams.get("status");
  const q = searchParams.get("q")?.trim();
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 25)));
  const offset = (page - 1) * limit;

  const settings = await getSystemSettings();
  const staleMs = settings.staleSessionHours * 3600 * 1000;

  const conditions = [
    gte(attendances.attendanceDate, from),
    lte(attendances.attendanceDate, to),
  ];

  if (jobRoleId) conditions.push(eq(users.jobRoleId, Number(jobRoleId)));
  if (status && status !== "ALL") {
    if (status === "INCOMPLETE") {
      conditions.push(
        or(
          eq(attendances.status, "INCOMPLETE"),
          and(
            eq(attendances.status, "OPEN"),
            sql`${attendances.clockInAt} < NOW() - (${settings.staleSessionHours} || ' hours')::interval`
          )
        )
      );
    } else {
      conditions.push(eq(attendances.status, status));
    }
  }
  if (q) {
    conditions.push(or(ilike(users.name, `%${q}%`), ilike(users.nip, `%${q}%`)));
  }

  const whereClause = and(...conditions);

  const [{ count }] = await db
    .select({ count: sql`count(*)::int` })
    .from(attendances)
    .innerJoin(users, eq(attendances.userId, users.id))
    .where(whereClause);

  const rows = await db
    .select({
      id: attendances.id,
      userId: attendances.userId,
      attendanceDate: attendances.attendanceDate,
      status: attendances.status,
      clockInAt: attendances.clockInAt,
      targetClockOutAt: attendances.targetClockOutAt,
      clockOutAt: attendances.clockOutAt,
      durationMinutes: attendances.durationMinutes,
      overtimeMinutes: attendances.overtimeMinutes,
      clockInPhotoPath: attendances.clockInPhotoPath,
      clockInLat: attendances.clockInLat,
      clockInLng: attendances.clockInLng,
      clockInDevice: attendances.clockInDevice,
      clockInMethod: attendances.clockInMethod,
      inputSource: attendances.inputSource,
      adminNote: attendances.adminNote,
      nip: users.nip,
      name: users.name,
      jobRoleId: users.jobRoleId,
      jobRoleName: jobRoles.name,
    })
    .from(attendances)
    .innerJoin(users, eq(attendances.userId, users.id))
    .leftJoin(jobRoles, eq(users.jobRoleId, jobRoles.id))
    .where(whereClause)
    .orderBy(desc(attendances.attendanceDate), desc(attendances.clockInAt))
    .limit(limit)
    .offset(offset);

  const nowMs = Date.now();
  const enriched = rows.map((r) => {
    const isStale =
      r.status === "OPEN" && r.clockInAt && nowMs - new Date(r.clockInAt).getTime() > staleMs;
    return {
      ...r,
      isStale,
      effectiveStatus: isStale ? "INCOMPLETE" : r.status,
    };
  });

  return NextResponse.json({
    data: enriched,
    pagination: {
      page,
      limit,
      total: count,
      total_pages: Math.ceil(count / limit),
    },
  });
}
