"use client";

import { useEffect, useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import { getMonthRange, toWibDateString } from "@/lib/time";

export default function AdminReportsPage() {
  const defaultRange = getMonthRange(toWibDateString(new Date()).slice(0, 7));
  const [from, setFrom] = useState(defaultRange.from);
  const [to, setTo] = useState(defaultRange.to);
  const [buildingId, setBuildingId] = useState("");
  const [divisionId, setDivisionId] = useState("");
  const [groupId, setGroupId] = useState("");
  const [org, setOrg] = useState({ buildings: [], divisions: [], groups: [] });

  useEffect(() => {
    fetch("/api/organization")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setOrg(d);
      })
      .catch(() => {});
  }, []);

  function buildExportUrl() {
    const params = new URLSearchParams({ from, to });
    if (buildingId) params.set("building_id", buildingId);
    if (divisionId) params.set("division_id", divisionId);
    if (groupId) params.set("group_id", groupId);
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

      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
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

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Gedung</label>
            <select
              value={buildingId}
              onChange={(e) => setBuildingId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            >
              <option value="">Semua Gedung</option>
              {org.buildings.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Divisi</label>
            <select
              value={divisionId}
              onChange={(e) => setDivisionId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            >
              <option value="">Semua Divisi</option>
              {org.divisions.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Group</label>
            <select
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            >
              <option value="">Semua Group</option>
              {org.groups.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          </div>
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
