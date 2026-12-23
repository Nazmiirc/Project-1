import { NextResponse } from "next/server";
import { and, desc, eq, gte, lte } from "drizzle-orm";
import { requireAuth } from "@/lib/guards";
import { db } from "@/lib/db";
import { attendances } from "@/lib/db/schema";
import { getMonthRange, toWibDateString } from "@/lib/time";

export async function GET(request) {
  const authResult = await requireAuth();
  if (authResult.error) return authResult.error;

  const { user } = authResult;
  const { searchParams } = new URL(request.url);
  const month = searchParams.get("month");
  let from = searchParams.get("from");
  let to = searchParams.get("to");

  if (month && /^\d{4}-\d{2}$/.test(month)) {
    const range = getMonthRange(month);
    from = range.from;
    to = range.to;
  } else if (!from || !to) {
    const currentMonth = toWibDateString(new Date()).slice(0, 7);
    const range = getMonthRange(currentMonth);
    from = range.from;
    to = range.to;
  }

  const rows = await db
    .select()
    .from(attendances)
    .where(
      and(
        eq(attendances.userId, user.id),
        gte(attendances.attendanceDate, from),
        lte(attendances.attendanceDate, to)
      )
    )
    .orderBy(desc(attendances.attendanceDate));

  const totalWorkMinutes = rows.reduce((acc, r) => acc + (r.durationMinutes || 0), 0);
  const totalOvertimeMinutes = rows.reduce((acc, r) => acc + (r.overtimeMinutes || 0), 0);

  return NextResponse.json({
    from,
    to,
    records: rows,
    summary: {
      total_records: rows.length,
      present_count: rows.filter((r) => r.status === "PRESENT").length,
      under_hours_count: rows.filter((r) => r.status === "UNDER_HOURS").length,
      sick_count: rows.filter((r) => r.status === "SICK").length,
      permit_count: rows.filter((r) => r.status === "PERMIT").length,
      alpha_count: rows.filter((r) => r.status === "ALPHA").length,
      total_work_minutes: totalWorkMinutes,
      total_overtime_minutes: totalOvertimeMinutes,
    },
  });
}
