import { attendanceAuditLogs } from "./db/schema.js";

/**
 * Append an immutable audit log entry inside a transaction or db instance.
 * @param {object} tx - Drizzle db or transaction
 * @param {object} params
 * @param {number} params.attendanceId
 * @param {string} params.actorUserId
 * @param {"CREATE_STATUS"|"OVERRIDE_CLOCK_OUT"|"EDIT_TIME"|"MANUAL_ENTRY"} params.action
 * @param {object|null} params.beforeJson
 * @param {object} params.afterJson
 * @param {string} params.reason
 */
export async function writeAuditLog(tx, { attendanceId, actorUserId, action, beforeJson, afterJson, reason }) {
  await tx.insert(attendanceAuditLogs).values({
    attendanceId,
    actorUserId,
    action,
    beforeJson: beforeJson ?? null,
    afterJson,
    reason,
  });
}
