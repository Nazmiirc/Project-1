"use client";

import { useEffect, useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import { getMonthRange, toWibDateString } from "@/lib/time";

export default function AdminReportsPage() {
  const defaultRange = getMonthRange(toWibDateString(new Date()).slice(0, 7));
  const [from, setFrom] = useState(defaultRange.from);
  const [to, setTo] = useState(defaultRange.to);
  const [jobRoleId, setJobRoleId] = useState("");
  const [roles, setRoles] = useState([]);

  useEffect(() => {
    fetch("/api/organization")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.roles) setRoles(d.roles);
      })
      .catch(() => {});
  }, []);

  function buildExportUrl() {
    const params = new URLSearchParams({ from, to });
    if (jobRoleId) params.set("job_role_id", jobRoleId);
    return `/api/admin/reports/export?${params.toString()}`;
  }

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Laporan & Ekspor Excel</h1>
        <p className="text-sm text-slate-500">
          Unduh file .xlsx berisi 2 sheet: Rekap Karyawan & Log Detail Harian
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Dari Tanggal</label>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Sampai Tanggal</label>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Filter Role</label>
          <select
            value={jobRoleId}
            onChange={(e) => setJobRoleId(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          >
            <option value="">Semua Role</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
        </div>

        <div className="pt-2">
          <a
            href={buildExportUrl()}
            className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <Download className="w-4 h-4" />
            Unduh Rekap Excel (.xlsx)
          </a>
        </div>
      </div>
    </div>
  );
}
