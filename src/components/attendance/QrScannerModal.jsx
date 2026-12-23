"use client";

import { useState } from "react";
import { QrCode, X } from "lucide-react";

export default function QrScannerModal({ open, onClose, onSubmitToken }) {
  const [token, setToken] = useState("");

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <QrCode className="w-5 h-5 text-sky-600" />
            <span>Verifikasi QR Gedung</span>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-xs text-slate-600">
          Masukkan kode token yang tampil pada layar monitor QR di lobi gedung Anda.
        </p>
        <input
          type="text"
          value={token}
          onChange={(e) => setToken(e.target.value.toUpperCase())}
          placeholder="Contoh: BLD-1-12345-ABCDEF123456"
          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
        />
        <button
          type="button"
          disabled={!token.trim()}
          onClick={() => onSubmitToken(token.trim())}
          className="w-full py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium disabled:opacity-50"
        >
          Simpan Token QR
        </button>
      </div>
    </div>
  );
}
