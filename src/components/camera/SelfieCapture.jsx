"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, RefreshCw, ShieldCheck } from "lucide-react";

/**
 * Live camera selfie capture using getUserMedia + canvas compression (100-200 KB).
 * Gallery/file upload is intentionally disallowed per PRD.
 */
export default function SelfieCapture({ onCapture, onCancel }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [consentGiven, setConsentGiven] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [capturedBlob, setCapturedBlob] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!consentGiven) return;

    let active = true;
    async function startCamera() {
      setError("");
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 720 }, height: { ideal: 720 } },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setCameraReady(true);
        }
      } catch (err) {
        if (typeof window !== "undefined" && !window.isSecureContext) {
          setError(
            "Browser memblokir kamera karena halaman tidak dibuka lewat HTTPS atau localhost."
          );
        } else if (err?.name === "NotFoundError" || err?.name === "DevicesNotFoundError") {
          setError("Perangkat kamera tidak ditemukan pada device ini.");
        } else if (err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError") {
          setError(
            "Izin kamera ditolak oleh browser atau macOS (cek System Settings -> Privacy & Security -> Camera)."
          );
        } else {
          setError(`Tidak dapat mengakses kamera (${err?.name || "Error"}): ${err?.message || ""}`);
        }
      }
    }

    startCamera();
    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [consentGiven]);

  function handleTakePhoto() {
    const video = videoRef.current;
    if (!video) return;

    const maxDim = 720;
    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 480;
    const scale = Math.min(1, maxDim / Math.max(vw, vh));
    const width = Math.round(vw * scale);
    const height = Math.round(vh * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, width, height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setError("Gagal mengambil gambar.");
          return;
        }
        const url = URL.createObjectURL(blob);
        setPreviewUrl(url);
        setCapturedBlob(blob);
      },
      "image/jpeg",
      0.75
    );
  }

  function handleSimulateDevPhoto() {
    const canvas = document.createElement("canvas");
    canvas.width = 480;
    canvas.height = 480;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, 480, 480);
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(240, 190, 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("DEV SELFIE SIMULATION", 240, 320);
    ctx.font = "14px monospace";
    ctx.fillText(new Date().toISOString(), 240, 355);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        setPreviewUrl(url);
        setCapturedBlob(blob);
      },
      "image/jpeg",
      0.8
    );
  }

  function handleRetake() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setCapturedBlob(null);
  }

  function handleConfirm() {
    if (capturedBlob) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      onCapture(capturedBlob);
    }
  }

  if (!consentGiven) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-6 h-6 text-purple-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-slate-900">Persetujuan Privasi (UU PDP)</h3>
            <p className="text-sm text-slate-600 mt-1">
              Untuk validasi kehadiran WFO, sistem akan mengambil foto selfie kamera secara langsung
              dan koordinat lokasi GPS saat ini. Foto disimpan secara privat dan hanya dapat diakses
              oleh Admin perusahaan untuk verifikasi absensi.
            </p>
          </div>
        </div>
        <div className="flex gap-2 justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => setConsentGiven(true)}
            className="px-4 py-2 rounded-lg bg-purple-700 text-white text-sm font-medium"
          >
            Setuju & Buka Kamera
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-slate-900 text-sm">Selfie Kamera Langsung</h3>
        <button type="button" onClick={onCancel} className="text-xs text-slate-500 hover:text-slate-800">
          Batal
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 text-red-700 text-xs border border-red-200 space-y-2">
          <div>{error}</div>
          {process.env.NODE_ENV !== "production" && (
            <button
              type="button"
              onClick={handleSimulateDevPhoto}
              className="px-3 py-1.5 rounded-md bg-purple-700 text-white text-xs font-medium"
            >
              Mode Dev: Gunakan Foto Simulasi
            </button>
          )}
        </div>
      )}

      <div className="relative aspect-square max-h-80 w-full mx-auto overflow-hidden rounded-xl bg-slate-900 flex items-center justify-center">
        {previewUrl ? (
          <img src={previewUrl} alt="Preview Selfie" className="w-full h-full object-cover" />
        ) : (
          <video ref={videoRef} playsInline muted className="w-full h-full object-cover -scale-x-100" />
        )}
      </div>

      {!previewUrl ? (
        <button
          type="button"
          disabled={!cameraReady}
          onClick={handleTakePhoto}
          className="w-full py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-medium text-sm flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Camera className="w-4 h-4" />
          Ambil Foto Selfie
        </button>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleRetake}
            className="py-2.5 rounded-xl border border-slate-300 text-slate-700 font-medium text-sm flex items-center justify-center gap-1.5"
          >
            <RefreshCw className="w-4 h-4" />
            Ulangi
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm"
          >
            Gunakan & Clock-In
          </button>
        </div>
      )}
    </div>
  );
}
