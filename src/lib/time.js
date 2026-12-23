/**
 * Timezone & server-time utilities (UTC <-> Asia/Jakarta WIB).
 * All database timestamps are stored as timestamptz (UTC).
 */

export const WIB_TIMEZONE = "Asia/Jakarta";

/**
 * Format a Date as YYYY-MM-DD in Asia/Jakarta (WIB).
 * @param {Date} [date=new Date()]
 * @returns {string}
 */
export function toWibDateString(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: WIB_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

/**
 * Format a Date as HH:mm or HH:mm:ss in Asia/Jakarta (WIB).
 * @param {Date|string|null|undefined} input
 * @param {boolean} [withSeconds=false]
 * @returns {string}
 */
export function formatWibTime(input, withSeconds = false) {
  if (!input) return "-";
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: WIB_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    ...(withSeconds ? { second: "2-digit" } : {}),
    hour12: false,
  })
    .format(date)
    .replace(/\./g, ":");
}

/**
 * Format a Date as "DD/MM/YYYY HH:mm WIB".
 * @param {Date|string|null|undefined} input
 * @returns {string}
 */
export function formatWibDateTime(input) {
  if (!input) return "-";
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return "-";
  const dateStr = new Intl.DateTimeFormat("id-ID", {
    timeZone: WIB_TIMEZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
  return `${dateStr} ${formatWibTime(date)} WIB`;
}

/**
 * Compute target clock-out Date by adding workDurationMinutes to clockInAt.
 * @param {Date} clockInAt
 * @param {number} [workDurationMinutes=540]
 * @returns {Date}
 */
export function computeTargetClockOut(clockInAt, workDurationMinutes = 540) {
  return new Date(clockInAt.getTime() + workDurationMinutes * 60 * 1000);
}

/**
 * Compute duration in whole minutes and overtime above requiredMinutes.
 * @param {Date} clockInAt
 * @param {Date} clockOutAt
 * @param {number} [requiredMinutes=540]
 * @returns {{ durationMinutes: number, overtimeMinutes: number }}
 */
export function computeWorkDuration(clockInAt, clockOutAt, requiredMinutes = 540) {
  const diffMs = Math.max(0, clockOutAt.getTime() - clockInAt.getTime());
  const durationMinutes = Math.floor(diffMs / 60000);
  const overtimeMinutes = Math.max(0, durationMinutes - requiredMinutes);
  return { durationMinutes, overtimeMinutes };
}

/**
 * Format minutes as "HH:MM" (e.g. 545 -> "09:05").
 * @param {number|null|undefined} minutes
 * @returns {string}
 */
export function formatMinutesToHHMM(minutes) {
  if (minutes === null || minutes === undefined || Number.isNaN(minutes)) return "-";
  const h = Math.floor(minutes / 60);
  const m = Math.abs(minutes % 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Get start and end YYYY-MM-DD strings for a YYYY-MM month.
 * @param {string} yearMonth
 * @returns {{ from: string, to: string }}
 */
export function getMonthRange(yearMonth) {
  const [y, m] = yearMonth.split("-").map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return {
    from: `${y}-${String(m).padStart(2, "0")}-01`,
    to: `${y}-${String(m).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`,
  };
}
