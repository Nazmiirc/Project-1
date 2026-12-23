"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

export default function SuperQrDisplayPage() {
  const [buildings, setBuildings] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [qrData, setQrData] = useState(null);
  const [qrImageUrl, setQrImageUrl] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/super/buildings")
      .then((r) => r.json())
      .then((d) => {
        const list = d.data || [];
        setBuildings(list);
        const active = list.find((b) => b.qrEnabled) || list[0];
        if (active) setSelectedId(String(active.id));
      });
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    let timer;

    async function fetchToken() {
      setError("");
      const res = await fetch(`/api/qr/buildings/${selectedId}/token`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "QR belum aktif.");
        setQrData(null);
        setQrImageUrl("");
        timer = setTimeout(fetchToken, 5000);
        return;
      }
      setQrData(json);
      const dataUrl = await QRCode.toDataURL(json.token, { width: 320, margin: 2 });
      setQrImageUrl(dataUrl);
      timer = setTimeout(fetchToken, Math.max(3, json.remainingSeconds) * 1000);
    }

    fetchToken();
    return () => clearTimeout(timer);
  }, [selectedId]);

  return (
    <div className="max-w-lg mx-auto space-y-5 text-center">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Display QR Lobi Gedung</h1>
        <select
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
        >
          {buildings.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-8 flex flex-col items-center space-y-4">
        {error ? (
          <div className="text-sm text-amber-700 bg-amber-50 p-4 rounded-xl border border-amber-200">
            {error}
          </div>
        ) : qrImageUrl ? (
          <>
            <img src={qrImageUrl} alt="QR Gedung" className="w-64 h-64" />
            <div className="font-mono text-sm font-semibold text-slate-800">{qrData?.token}</div>
            <div className="text-xs text-slate-500">
              Berubah otomatis setiap {qrData?.refresh_seconds} detik
            </div>
          </>
        ) : (
          <div className="text-sm text-slate-500">Memuat QR...</div>
        )}
      </div>
    </div>
  );
}
