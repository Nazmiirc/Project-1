"use client";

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
      <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-sm text-slate-500">
        Memuat status absensi...
      </div>
    );
  }

  const user = data?.user;
  const activeSession = data?.active_session;
  const todayRecord = data?.today_record;
  const qrMode = data?.qr_mode || "off";

  return (
    <div className="space-y-4">
      {/* User & Placement Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-slate-500">NIP: {user?.nip}</p>
            <h1 className="text-lg font-bold text-slate-900">{user?.name}</h1>
          </div>
          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
            Wajib {Math.round((user?.work_duration_minutes || 540) / 60)} Jam
          </span>
        </div>
        <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap gap-3 text-xs text-slate-600">
          <span className="flex items-center gap-1">
            <Building2 className="w-3.5 h-3.5 text-slate-400" />
            {user?.building?.name || "Belum ditempatkan"}
          </span>
          {user?.division && <span>• {user.division.name}</span>}
          {user?.group && <span>• {user.group.name}</span>}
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
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5 text-center">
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
            <p className="text-xs uppercase tracking-wider text-slate-400 mb-1">
              Sisa Waktu Wajib Kerja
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
            className={`w-full py-3.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition ${
              canClockOutNow
                ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                : "bg-slate-200 text-slate-500 cursor-not-allowed"
            }`}
          >
            <LogOut className="w-4 h-4" />
            {submitting
              ? "Memproses..."
              : canClockOutNow
                ? "Clock-Out Sekarang"
                : "Clock-Out Terkunci (< 9 Jam)"}
          </button>

          {!canClockOutNow && (
            <p className="text-xs text-slate-400">
              Perlu pulang cepat darurat? Hubungi Admin untuk Override Clock-Out.
            </p>
          )}
        </div>
      ) : todayRecord ? (
        /* Completed / Non-hadir today */
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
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
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-center">
          <div className="w-12 h-12 rounded-full bg-sky-50 text-sky-600 flex items-center justify-center mx-auto">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-bold text-slate-900">Siap Memulai Kerja?</h2>
            <p className="text-xs text-slate-500 mt-1">
              Pastikan Anda berada di area kantor dan mengizinkan akses kamera & GPS.
            </p>
          </div>

          {qrMode !== "off" && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setQrModalOpen(true)}
                className="w-full py-2.5 rounded-xl border border-sky-300 bg-sky-50 text-sky-800 text-xs font-medium flex items-center justify-center gap-2"
              >
                <QrCode className="w-4 h-4" />
                {qrToken ? `QR Tersimpan: ${qrToken}` : "Scan / Input QR Gedung"}
              </button>
            </div>
          )}

          <button
            type="button"
            disabled={submitting || (qrMode === "required" && !qrToken)}
            onClick={() => setShowCamera(true)}
            className="w-full py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <LogIn className="w-4 h-4" />
            {submitting ? "Mengirim Clock-In..." : "Clock-In Sekarang"}
          </button>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
            <MapPin className="w-3.5 h-3.5" />
            <span>Menggunakan waktu server WIB & GPS perangkat</span>
          </div>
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
