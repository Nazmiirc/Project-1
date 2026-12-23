import { db } from "./db/index.js";
import { systemSettings } from "./db/schema.js";

export const DEFAULT_SETTINGS = {
  default_work_minutes: "540",
  stale_session_hours: "16",
  global_qr_mode: "off", // off | optional | required
  allow_clock_in_outside_radius: "true",
  photo_retention_months: "12",
};

/**
 * Load all system settings merged with defaults.
 * @returns {Promise<{ defaultWorkMinutes: number, staleSessionHours: number, globalQrMode: string, allowClockInOutsideRadius: boolean, photoRetentionMonths: number, raw: Record<string, string> }>}
 */
export async function getSystemSettings() {
  const rows = await db.select().from(systemSettings);
  const map = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    map[row.key] = row.value;
  }

  return {
    defaultWorkMinutes: Number(map.default_work_minutes) || 540,
    staleSessionHours: Number(map.stale_session_hours) || 16,
    globalQrMode: map.global_qr_mode || "off",
    allowClockInOutsideRadius: map.allow_clock_in_outside_radius === "true",
    photoRetentionMonths: Number(map.photo_retention_months) || 12,
    raw: map,
  };
}
