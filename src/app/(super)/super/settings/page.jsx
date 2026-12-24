"use client";

import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";

export default function SuperSettingsPage() {
  const [form, setForm] = useState({
    default_work_minutes: 540,
    stale_session_hours: 16,
    global_qr_mode: "off",
    allow_clock_in_outside_radius: true,
    photo_retention_months: 12,
  });
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/super/settings")
      .then((r) => r.json())
      .then((d) => {
        setForm({
          default_work_minutes: d.defaultWorkMinutes ?? 540,
          stale_session_hours: d.staleSessionHours ?? 16,
          global_qr_mode: d.globalQrMode ?? "off",
          allow_clock_in_outside_radius: d.allowClockInOutsideRadius ?? true,
          photo_retention_months: d.photoRetentionMonths ?? 12,
        });
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setSaved(false);
    const res = await fetch("/api/super/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) setSaved(true);
  }

  if (loading) {
    return (
      <div className="max-w-xl space-y-4" aria-busy="true" aria-label="Memuat pengaturan">
        <div className="skeleton h-8 w-64" />
        <div className="skeleton h-4 w-full" />
        <div className="glass p-6 space-y-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-2">
              <div className="skeleton h-4 w-40" />
              <div className="skeleton h-10 w-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Pengaturan Global Sistem</h1>
        <p className="text-sm text-slate-500">
          Konfigurasi durasi kerja, alert lupa clock-out, mode QR, radius GPS, dan retensi foto
        </p>
      </div>

      {saved && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          Pengaturan berhasil disimpan.
        </div>
      )}

      <form onSubmit={handleSave} className="glass p-6 space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Durasi Kerja Wajib Default (Menit)
          </label>
          <input
            type="number"
            min={60}
            max={1440}
            value={form.default_work_minutes}
            onChange={(e) => setForm({ ...form, default_work_minutes: Number(e.target.value) })}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
          <span className="text-[11px] text-slate-400">Default: 540 menit (9 jam)</span>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Batas Alert Sesi Menggantung / Lupa Clock-Out (Jam)
          </label>
          <input
            type="number"
            min={10}
            max={48}
            value={form.stale_session_hours}
            onChange={(e) => setForm({ ...form, stale_session_hours: Number(e.target.value) })}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Mode Global QR Dinamis
          </label>
          <select
            value={form.global_qr_mode}
            onChange={(e) => setForm({ ...form, global_qr_mode: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          >
            <option value="off">Off (Nonaktif - Default)</option>
            <option value="optional">Optional (Opsional jika gedung aktifkan QR)</option>
            <option value="required">Required (Wajib scan QR pada gedung aktif)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Retensi Penyimpanan Foto Selfie (Bulan)
          </label>
          <input
            type="number"
            min={1}
            max={60}
            value={form.photo_retention_months}
            onChange={(e) => setForm({ ...form, photo_retention_months: Number(e.target.value) })}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-700 pt-1">
          <input
            type="checkbox"
            checked={form.allow_clock_in_outside_radius}
            onChange={(e) =>
              setForm({ ...form, allow_clock_in_outside_radius: e.target.checked })
            }
          />
          Izinkan clock-in di luar radius GPS (tetap mencatat koordinat mentah)
        </label>

        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-purple-700 text-white text-sm font-medium"
        >
          Simpan Pengaturan
        </button>
      </form>
    </div>
  );
}
