"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, UserPlus } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    nip: "",
    name: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function update(key) {
    return (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (form.password !== form.confirm) {
      setError("Konfirmasi password tidak sama.");
      return;
    }
    if (form.password.length < 8) {
      setError("Password minimal 8 karakter.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nip: form.nip.trim(),
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
        }),
      });
      const json = await res.json();

      if (!res.ok) {
        setError(json.error || "Gagal mendaftar.");
        setLoading(false);
        return;
      }

      const login = await authClient.signIn.email({
        email: form.email.trim(),
        password: form.password,
      });

      if (login.error) {
        setError("Akun berhasil dibuat. Silakan login.");
        setLoading(false);
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan koneksi. Silakan coba lagi.");
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-x-hidden px-4 py-10">
      <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-purple-300/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-indigo-300/40 blur-3xl" />

      <div className="relative w-full max-w-md">
        <div className="glass p-6 sm:p-8">
          <div className="mb-5 flex items-center justify-between">
            <Link
              href="/login"
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-slate-600 transition hover:bg-white/60 hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4" />
              Login
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-50/80 px-2.5 py-1 text-xs font-medium text-purple-800">
              <UserPlus className="h-3.5 w-3.5" />
              Baru
            </span>
          </div>

          <div className="mb-5 text-center">
            <h1 className="text-xl font-bold text-slate-900">Daftar Akun Karyawan</h1>
            <p className="mt-1 text-sm text-slate-600">
              Isi NIP yang diberikan admin untuk membuat akun.
            </p>
          </div>

          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50/80 p-3 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">NIP</label>
              <input
                required
                value={form.nip}
                onChange={update("nip")}
                placeholder="Contoh: EMP001"
                className="field"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Nama Lengkap</label>
              <input
                required
                minLength={2}
                value={form.name}
                onChange={update("name")}
                placeholder="Nama sesuai data administrasi"
                className="field"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
              <input
                required
                type="email"
                value={form.email}
                onChange={update("email")}
                placeholder="nama@perusahaan.co.id"
                className="field"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Password</label>
              <input
                required
                type="password"
                minLength={8}
                value={form.password}
                onChange={update("password")}
                placeholder="Minimal 8 karakter"
                className="field"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Konfirmasi Password</label>
              <input
                required
                type="password"
                minLength={8}
                value={form.confirm}
                onChange={update("confirm")}
                placeholder="Ulangi password"
                className="field"
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
              {loading ? "Mendaftar..." : "Daftar"}
            </button>
          </form>

          <p className="mt-4 text-center text-xs text-slate-500">
            NIP belum punya? Hubungi admin untuk menciptakan akun karyawan.
          </p>
        </div>
      </div>
    </div>
  );
}