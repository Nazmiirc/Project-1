import { NextResponse } from "next/server";
import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { requireRole } from "@/lib/guards";
import { db } from "@/lib/db";
import { attendanceAuditLogs, attendances, users } from "@/lib/db/schema";

export async function GET(request) {
  const authResult = await requireRole(["super_admin"]);
  if (authResult.error) return authResult.error;

  const { searchParams } = new URL(request.url);
  const actorId = searchParams.get("actor_id");
  const userId = searchParams.get("user_id");
  const action = searchParams.get("action");
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 25)));
  const offset = (page - 1) * limit;

  const actorUser = alias(users, "actor_user");
  const targetUser = alias(users, "target_user");

  const conditions = [];
  if (actorId) conditions.push(eq(attendanceAuditLogs.actorUserId, actorId));
  if (userId) conditions.push(eq(attendances.userId, userId));
  if (action && action !== "ALL") conditions.push(eq(attendanceAuditLogs.action, action));
  if (from) conditions.push(gte(attendanceAuditLogs.createdAt, new Date(`${from}T00:00:00+07:00`)));
  if (to) conditions.push(lte(attendanceAuditLogs.createdAt, new Date(`${to}T23:59:59+07:00`)));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [{ count }] = await db
    .select({ count: sql`count(*)::int` })
    .from(attendanceAuditLogs)
    .innerJoin(attendances, eq(attendanceAuditLogs.attendanceId, attendances.id))
    .where(whereClause);

  const rows = await db
    .select({
      id: attendanceAuditLogs.id,
      attendanceId: attendanceAuditLogs.attendanceId,
      attendanceDate: attendances.attendanceDate,
      action: attendanceAuditLogs.action,
      reason: attendanceAuditLogs.reason,
      beforeJson: attendanceAuditLogs.beforeJson,
      afterJson: attendanceAuditLogs.afterJson,
      createdAt: attendanceAuditLogs.createdAt,
      actorId: actorUser.id,
      actorName: actorUser.name,
      actorNip: actorUser.nip,
      targetUserId: targetUser.id,
      targetUserName: targetUser.name,
      targetUserNip: targetUser.nip,
    })
    .from(attendanceAuditLogs)
    .innerJoin(attendances, eq(attendanceAuditLogs.attendanceId, attendances.id))
    .innerJoin(actorUser, eq(attendanceAuditLogs.actorUserId, actorUser.id))
    .innerJoin(targetUser, eq(attendances.userId, targetUser.id))
    .where(whereClause)
    .orderBy(desc(attendanceAuditLogs.createdAt))
    .limit(limit)
    .offset(offset);

  return NextResponse.json({
    data: rows,
    pagination: {
      page,
      limit,
      total: count,
      total_pages: Math.ceil(count / limit),
    },
  });
}
