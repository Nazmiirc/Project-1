"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock, Users, UserX } from "lucide-react";
import { formatWibDateTime, toWibDateString } from "@/lib/time";

export default function AdminDashboardPage() {
  const [date, setDate] = useState(() => toWibDateString(new Date()));
  const [buildingId, setBuildingId] = useState("");
  const [buildings, setBuildings] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/organization")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.buildings) setBuildings(d.buildings);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ date });
    if (buildingId) params.set("building_id", buildingId);

    fetch(`/api/admin/dashboard?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => setDashboard(d))
      .finally(() => setLoading(false));
  }, [date, buildingId]);

  const s = dashboard?.summary || {};
  const staleAlerts = dashboard?.stale_alerts || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Dashboard Harian</h1>
          <p className="text-sm text-slate-500">Ringkasan kehadiran WFO seluruh unit organisasi</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
          />
          <select
            value={buildingId}
            onChange={(e) => setBuildingId(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
          >
            <option value="">Semua Gedung</option>
            {buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="p-8 bg-white rounded-xl border border-slate-200 text-center text-sm text-slate-500">
          Memuat data dashboard...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Total Karyawan</span>
                <Users className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-1">{s.total_employees ?? 0}</div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between text-xs text-emerald-600 font-medium">
                <span>Hadir (&gt;= 9 Jam)</span>
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div className="text-2xl font-bold text-emerald-700 mt-1">{s.present ?? 0}</div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between text-xs text-sky-600 font-medium">
                <span>Sedang Bekerja (OPEN)</span>
                <Clock className="w-4 h-4" />
              </div>
              <div className="text-2xl font-bold text-sky-700 mt-1">{s.open ?? 0}</div>
            </div>

            <div className="bg-white rounded-xl border border-rose-200 p-4">
              <div className="flex items-center justify-between text-xs text-rose-600 font-medium">
                <span>Alert Lupa Clock-Out</span>
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div className="text-2xl font-bold text-rose-700 mt-1">
                {s.stale_open_alerts ?? 0}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                <span>Sakit/Izin/Alpha/Belum</span>
                <UserX className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-2xl font-bold text-slate-800 mt-1">
                {(s.sick ?? 0) + (s.permit ?? 0) + (s.alpha ?? 0) + (s.not_clocked_in ?? 0)}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Sakit: {s.sick ?? 0} • Izin: {s.permit ?? 0} • Alpha: {s.alpha ?? 0} • Belum:{" "}
                {s.not_clocked_in ?? 0}
              </div>
            </div>
          </div>

          {/* Stale OPEN alerts table */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-semibold text-sm text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-500" />
                Sesi Menggantung (Melewati {dashboard?.stale_session_hours || 16} Jam)
              </h2>
              <Link
                href="/admin/attendances?status=INCOMPLETE"
                className="text-xs text-sky-600 hover:underline font-medium"
              >
                Kelola di Monitoring →
              </Link>
            </div>
            {staleAlerts.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">
                Tidak ada alert sesi lupa clock-out saat ini.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                    <tr>
                      <th className="px-4 py-2.5">NIP / Nama</th>
                      <th className="px-4 py-2.5">Unit</th>
                      <th className="px-4 py-2.5">Tanggal Absen</th>
                      <th className="px-4 py-2.5">Clock-In</th>
                      <th className="px-4 py-2.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {staleAlerts.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-2.5">
                          <div className="font-medium text-slate-900">{item.userName}</div>
                          <div className="text-xs text-slate-500">{item.userNip}</div>
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-600">
                          {item.buildingName || "-"} / {item.divisionName || "-"}
                        </td>
                        <td className="px-4 py-2.5">{item.attendanceDate}</td>
                        <td className="px-4 py-2.5 text-xs">{formatWibDateTime(item.clockInAt)}</td>
                        <td className="px-4 py-2.5 text-right">
                          <Link
                            href="/admin/attendances?status=INCOMPLETE"
                            className="text-xs px-2.5 py-1 rounded bg-rose-50 text-rose-700 border border-rose-200 font-medium"
                          >
                            Tutup Sesi
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
