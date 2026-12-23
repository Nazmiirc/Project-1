import { z } from "zod";

export const overrideClockOutSchema = z.object({
  clock_out_at: z.string().datetime().optional().nullable(),
  status: z.enum(["UNDER_HOURS", "PRESENT", "SICK", "PERMIT"]),
  reason: z.string().trim().min(3, "Alasan wajib diisi minimal 3 karakter"),
});

export const editAttendanceSchema = z.object({
  clock_in_at: z.string().datetime().optional().nullable(),
  clock_out_at: z.string().datetime().optional().nullable(),
  status: z.enum(["OPEN", "PRESENT", "INCOMPLETE", "UNDER_HOURS", "SICK", "PERMIT", "ALPHA"]).optional(),
  admin_note: z.string().optional().nullable(),
  reason: z.string().trim().min(3, "Alasan koreksi wajib diisi minimal 3 karakter"),
});

export const manualAttendanceSchema = z.object({
  user_id: z.string().min(1, "Karyawan wajib dipilih"),
  attendance_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal YYYY-MM-DD"),
  status: z.enum(["SICK", "PERMIT", "ALPHA", "PRESENT", "UNDER_HOURS"]),
  clock_in_at: z.string().datetime().optional().nullable(),
  clock_out_at: z.string().datetime().optional().nullable(),
  reason: z.string().trim().min(3, "Alasan wajib diisi minimal 3 karakter"),
});

export const createEmployeeSchema = z.object({
  nip: z.string().trim().min(2, "NIP wajib diisi"),
  name: z.string().trim().min(2, "Nama wajib diisi"),
  email: z.string().email("Email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
  building_id: z.coerce.number().int().positive().nullable().optional(),
  division_id: z.coerce.number().int().positive().nullable().optional(),
  group_id: z.coerce.number().int().positive().nullable().optional(),
  work_duration_minutes: z.coerce.number().int().min(60).max(1440).default(540),
});

export const updateEmployeeSchema = z.object({
  name: z.string().trim().min(2).optional(),
  email: z.string().email().optional(),
  nip: z.string().trim().min(2).optional(),
  building_id: z.coerce.number().int().positive().nullable().optional(),
  division_id: z.coerce.number().int().positive().nullable().optional(),
  group_id: z.coerce.number().int().positive().nullable().optional(),
  work_duration_minutes: z.coerce.number().int().min(60).max(1440).optional(),
  is_active: z.boolean().optional(),
});

export const resetPasswordSchema = z.object({
  new_password: z.string().min(6, "Password baru minimal 6 karakter"),
});

export const buildingSchema = z.object({
  name: z.string().trim().min(2),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  radius_meters: z.coerce.number().int().min(10).max(5000).default(150),
  qr_enabled: z.boolean().default(false),
  qr_refresh_seconds: z.coerce.number().int().min(10).max(120).default(30),
});

export const divisionSchema = z.object({
  building_id: z.coerce.number().int().positive(),
  name: z.string().trim().min(2),
});

export const groupSchema = z.object({
  division_id: z.coerce.number().int().positive(),
  name: z.string().trim().min(2),
});

export const settingsSchema = z.object({
  default_work_minutes: z.coerce.number().int().min(60).max(1440).optional(),
  stale_session_hours: z.coerce.number().int().min(10).max(48).optional(),
  global_qr_mode: z.enum(["off", "optional", "required"]).optional(),
  allow_clock_in_outside_radius: z.boolean().optional(),
  photo_retention_months: z.coerce.number().int().min(1).max(60).optional(),
});
