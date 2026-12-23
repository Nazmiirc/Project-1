# Aplikasi Absensi Perusahaan (Web-Based / PWA)

Aplikasi absensi karyawan berbasis web (Mobile-First PWA + Desktop Admin) sesuai spesifikasi **PRD v1.2** menggunakan stack JavaScript murni (`.js`/`.jsx`).

## Fitur

- **Absensi karyawan:** clock-in/clock-out dengan selfie, GPS, QR gedung, dan riwayat.
- **Panel admin:** monitoring absensi, koreksi/manual entry, laporan Excel, dan kelola data karyawan.
- **Manajemen role & jabatan (super admin):** hanya super admin yang boleh mengubah role akun karyawan (`employee`, `admin`, `super_admin`) dan jabatan (job role) dari halaman Data Karyawan. Admin tidak dapat mengubah role/jabatan, dan akun tidak boleh mengubah role dirinya sendiri. Super admin terakhir tidak bisa diubah.
- **Pendaftaran akun:** halaman `/register` untuk karyawan yang sudah punya NIP. Role selalu `employee`; super admin tidak bisa dibuat lewat pendaftaran.
- **Profil user:** foto profil (di-upload dan dikompres, disimpan privat) dan bio maksimal 200 karakter. Foto dapat diubah kapan saja di halaman Profil.
- **UI:** glassmorphism dengan latar gradient, hover/focus states, dan responsive mobile-first.

## Tech Stack
- **Framework:** Next.js 16 App Router (`src/proxy.js`) + React 19
- **Styling:** Tailwind CSS v4
- **Database & ORM:** PostgreSQL 19 + Drizzle ORM (`src/lib/db/schema.js`)
- **Autentikasi & RBAC:** Better Auth (login NIP via plugin `username` atau Email)
- **Validasi:** Zod
- **Ekspor & Impor Excel:** `@protobi/exceljs` (ekspor 2 sheet) & `read-excel-file` (impor massal)
- **Penyimpanan Foto Privat:** Cloudflare R2 (Signed URL berumur pendek)

## Setup & Menjalankan Secara Lokal

1. Salin `.env.example` menjadi `.env`:
   ```bash
   cp .env.example .env
   ```
   Isi `DATABASE_URL`, `BETTER_AUTH_SECRET`, serta kredensial Cloudflare R2 (`R2_*`) dan `CRON_SECRET`.

2. Push skema database & jalankan seed awal:
   ```bash
   npm run db:push
   npm run db:seed
   ```
   Akun default hasil seed:
   - **Super Admin:** `SUPER01` / `superadmin@perusahaan.co.id` (password: `SuperAdmin123!`)
   - **Karyawan Contoh:** `EMP001` / `karyawan1@perusahaan.co.id` (password: `Password123!`)

3. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```

4. Jalankan unit test & build produksi:
   ```bash
   npm test
   npm run build
   ```

Catatan: kolom `users.bio` ditambahkan dengan `npm run db:push`. Foto profil memakai penyimpanan privat yang sama dengan selfie (Cloudflare R2 bila `R2_*` terisi, fallback `.local-uploads/` di dev). Untuk produksi, isi kredensial R2 agar foto profil tidak butuh fallback lokal.
