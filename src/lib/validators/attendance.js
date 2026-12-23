import { z } from "zod";

export const clockInSchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  device: z.enum(["mobile", "desktop"]),
  idempotency_key: z.string().min(8).max(128),
  qr_token: z.string().optional().nullable(),
});

export const clockOutSchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional().nullable(),
  lng: z.coerce.number().min(-180).max(180).optional().nullable(),
});

export const changePasswordSchema = z.object({
  current_password: z.string().min(1, "Password saat ini wajib diisi"),
  new_password: z.string().min(6, "Password baru minimal 6 karakter"),
});
