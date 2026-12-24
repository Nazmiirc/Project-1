"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  MapPin,
  QrCode,
} from "lucide-react";
import SelfieCapture from "@/components/camera/SelfieCapture";
import CountdownTimer from "@/components/attendance/CountdownTimer";
import QrScannerModal from "@/components/attendance/QrScannerModal";
import StatusBadge from "@/components/ui/StatusBadge";
import { formatWibTime, formatMinutesToHHMM } from "@/lib/time";

function initials(name) {
  return String(name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "?";
}

function detectDeviceType() {
  if (typeof navigator === "undefined") return "desktop";
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ? "mobile" : "desktop";
}

function getCurrentPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Browser tidak mendukung GPS/Geolocation."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => reject(new Error("Izin lokasi GPS ditolak atau gagal didapatkan.")),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  });
}

export default function EmployeeHomePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [showCamera, setShowCamera] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [canClockOutNow, setCanClockOutNow] = useState(false);

  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrToken, setQrToken] = useState("");

  const fetchActive = useCallback(async () => {
    try {
      const res = await fetch("/api/attendances/active");
      if (!res.ok) {
        if (res.status === 401) window.location.href = "/login";
        return;
      }
      const json = await res.json();
      setData(json);
      setCanClockOutNow(Boolean(json.can_clock_out));
    } catch {
      setError("Gagal memuat status absensi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchActive();
  }, [fetchActive]);

  async function handleClockInCapture(blob) {
    setShowCamera(false);
    setSubmitting(true);
    setError("");
    setSuccessMsg("");

    try {
      const coords = await getCurrentPosition();
      const idempotencyKey =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

      const formData = new FormData();
      formData.append("photo", blob, "selfie.jpg");
      formData.append("lat", String(coords.lat));
      formData.append("lng", String(coords.lng));
      formData.append("device", detectDeviceType());
      formData.append("idempotency_key", idempotencyKey);
      if (qrToken) formData.append("qr_token", qrToken);

      const res = await fetch("/api/attendances/clock-in", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal melakukan clock-in.");
      } else {
        setSuccessMsg("Clock-In berhasil dicatat menggunakan waktu server.");
        setQrToken("");
        await fetchActive();
      }
    } catch (err) {
      setError(err?.message || "Gagal mengambil lokasi GPS atau mengirim data.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleClockOut() {
    setSubmitting(true);
    setError("");
    setSuccessMsg("");

    try {
      let coords = { lat: null, lng: null };
      try {
        coords = await getCurrentPosition();
      } catch {
        // Passive optional GPS on clock-out
      }

      const res = await fetch("/api/attendances/clock-out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(coords),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal melakukan clock-out.");
      } else {
        setSuccessMsg("Clock-Out berhasil. Terima kasih atas kerja keras Anda hari ini!");
        await fetchActive();
      }
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Memuat status absensi">
        <div className="glass p-5 space-y-3">
          <div className="flex items-center gap-3">
            <div className="skeleton h-14 w-14 rounded-2xl" />
            <div className="flex-1 space-y-2">
              <div className="skeleton h-4 w-24" />
              <div className="skeleton h-6 w-40" />
              <div className="skeleton h-3 w-56" />
            </div>
          </div>
          <div className="skeleton h-10 w-full" />
        </div>
        <div className="card p-5 space-y-3">
          <div className="skeleton h-5 w-32" />
          <div className="skeleton h-16 w-full" />
          <div className="skeleton h-12 w-40" />
        </div>
      </div>
    );
  }

  const user = data?.user;
  const activeSession = data?.active_session;
  const todayRecord = data?.today_record;
  const qrMode = data?.qr_mode || "off";
  const workHours = Math.round((user?.work_duration_minutes || 540) / 60);
  const today = new Date().toLocaleDateString("id-ID", {
    weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Jakarta",
  });
  const needQr = qrMode === "required" && !qrToken;
  const steps = [
    ...(qrMode !== "off" ? [`Scan QR gedung${qrMode === "required" ? "" : " (opsional)"}`] : []),
    "Tekan Absen Masuk, lalu ambil selfie",
    "Izinkan akses lokasi (GPS)",
  ];

  return (
    <div className="space-y-4">
      <div className="glass relative overflow-hidden p-5">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-purple-400/20 blur-2xl" />
        <div className="relative flex items-start gap-3">
          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-600 text-lg font-bold text-white shadow-lg shadow-purple-900/20">
            {initials(user?.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium uppercase tracking-wider text-purple-700 dark:text-purple-300">
              {today}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              Halo, {user?.name}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {user?.job_role?.name || "Jabatan belum ditentukan"}, NIP {user?.nip} ·
              Wajib kerja {workHours} jam
            </p>
          </div>
        </div>
        <div className="relative mt-4 flex items-center justify-between gap-3 border-t border-purple-900/10 pt-3 dark:border-white/10">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Absensi hari ini terpusat di bawah.
          </p>
          <Link
            href="/profile"
            className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-purple-700 transition hover:bg-purple-50 dark:text-purple-300 dark:hover:bg-purple-500/10"
          >
            Profil
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Active Session (OPEN) */}
      {activeSession ? (
        <div className="card p-5 space-y-5 text-center">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Tanggal Absen: {activeSession.attendanceDate}
            </span>
            <StatusBadge status={data?.is_stale ? "INCOMPLETE" : "OPEN"} />
          </div>

          {data?.is_stale && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs text-left">
              Sesi ini sudah melewati batas wajar. Jika Anda lupa clock-out, silakan hubungi Admin
              untuk menutup sesi.
            </div>
          )}

          <div className="py-2">
            <p className="text-sm text-slate-500 mb-1">
              Sisa waktu kerja
            </p>
            <CountdownTimer
              serverNowIso={data.server_now}
              targetClockOutIso={activeSession.targetClockOutAt}
              onReachedZero={() => setCanClockOutNow(true)}
            />
            <div className="mt-3 flex justify-center gap-6 text-xs text-slate-600">
              <div>
                <span className="block text-slate-400">Masuk (WIB)</span>
                <span className="font-semibold">{formatWibTime(activeSession.clockInAt)}</span>
              </div>
              <div>
                <span className="block text-slate-400">Target Pulang (WIB)</span>
                <span className="font-semibold">
                  {formatWibTime(activeSession.targetClockOutAt)}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={!canClockOutNow || submitting}
            onClick={handleClockOut}
            className={`btn ${
              canClockOutNow
                ? "bg-purple-700 hover:bg-purple-800 text-white"
                : "bg-slate-200 text-slate-500 cursor-not-allowed"
            }`}
          >
            <LogOut className="w-4 h-4" />
            {submitting
              ? "Memproses..."
              : canClockOutNow
                ? "Absen Pulang"
                : `Absen Pulang aktif setelah ${workHours} jam`}
          </button>

          {!canClockOutNow && (
            <p className="text-xs text-slate-400">
              Perlu pulang cepat darurat? Hubungi Admin untuk Override Clock-Out.
            </p>
          )}
        </div>
      ) : todayRecord ? (
        /* Completed / Non-hadir today */
        <div className="card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Status Hari Ini ({todayRecord.attendanceDate})</h2>
            <StatusBadge status={todayRecord.status} />
          </div>
          <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 rounded-xl p-3 text-xs">
            <div>
              <span className="block text-slate-400">Masuk</span>
              <span className="font-semibold text-slate-900">
                {formatWibTime(todayRecord.clockInAt)}
              </span>
            </div>
            <div>
              <span className="block text-slate-400">Pulang</span>
              <span className="font-semibold text-slate-900">
                {formatWibTime(todayRecord.clockOutAt)}
              </span>
            </div>
            <div>
              <span className="block text-slate-400">Durasi</span>
              <span className="font-semibold text-slate-900">
                {formatMinutesToHHMM(todayRecord.durationMinutes)}
              </span>
            </div>
          </div>
          {todayRecord.adminNote && (
            <p className="text-xs text-slate-500">Catatan Admin: {todayRecord.adminNote}</p>
          )}
        </div>
      ) : showCamera ? (
        <SelfieCapture
          onCapture={handleClockInCapture}
          onCancel={() => setShowCamera(false)}
        />
      ) : (
        /* Ready to Clock-In */
        <div className="card p-5 space-y-4">
          <h2 className="text-lg font-bold">Kamu belum absen hari ini</h2>
          <ol className="space-y-3">
            {steps.map((text, i) => (
              <li key={text} className="flex items-center gap-3 text-sm text-slate-700">
                <span className="w-7 h-7 shrink-0 rounded-full bg-purple-50 text-purple-800 font-bold flex items-center justify-center">
                  {i + 1}
                </span>
                {text}
              </li>
            ))}
          </ol>

          {qrMode !== "off" && (
            <button type="button" onClick={() => setQrModalOpen(true)} className="btn border-2 border-purple-700 text-purple-800">
              <QrCode className="w-5 h-5" />
              {qrToken ? "QR tersimpan, scan ulang" : "Scan QR gedung"}
            </button>
          )}

          <button
            type="button"
            disabled={submitting || needQr}
            onClick={() => setShowCamera(true)}
            className="btn bg-purple-700 hover:bg-purple-800 text-white disabled:bg-slate-200 disabled:text-slate-500"
          >
            <LogIn className="w-5 h-5" />
            {submitting ? "Mengirim absen..." : "Absen Masuk"}
          </button>
          {needQr && <p className="text-sm text-center text-amber-700">Scan QR gedung dulu untuk bisa absen.</p>}
        </div>
      )}

      <QrScannerModal
        open={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        onSubmitToken={(tok) => {
          setQrToken(tok);
          setQrModalOpen(false);
        }}
      />
    </div>
  );
}
