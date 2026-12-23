"use client";

import { useEffect, useState } from "react";
import StatusBadge from "@/components/ui/StatusBadge";
import { formatMinutesToHHMM, formatWibTime, toWibDateString } from "@/lib/time";

export default function EmployeeHistoryPage() {
  const [month, setMonth] = useState(() => toWibDateString(new Date()).slice(0, 7));
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/attendances/me?month=${month}`)
      .then((r) => r.json())
      .then((d) => {
        setRecords(d.records || []);
        setSummary(d.summary || null);
      })
      .finally(() => setLoading(false));
  }, [month]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-slate-900">Riwayat Kehadiran</h1>
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
        />
      </div>

      {summary && (
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-white rounded-xl border border-slate-200 p-3 text-center">
            <div className="text-xs text-slate-500">Hadir</div>
            <div className="text-lg font-bold text-emerald-600">{summary.present_count}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-3 text-center">
            <div className="text-xs text-slate-500">Total Jam</div>
            <div className="text-lg font-bold text-slate-900">
              {formatMinutesToHHMM(summary.total_work_minutes)}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-3 text-center">
            <div className="text-xs text-slate-500">Sakit/Izin</div>
            <div className="text-lg font-bold text-purple-600">
              {summary.sick_count + summary.permit_count}
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-sm text-slate-500">
          Memuat riwayat...
        </div>
      ) : records.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-sm text-slate-500">
          Belum ada catatan absensi pada bulan ini.
        </div>
      ) : (
        <div className="space-y-2.5">
          {records.map((r) => (
            <div
              key={r.id}
              className="bg-white rounded-xl border border-slate-200 p-3.5 flex items-center justify-between"
            >
              <div>
                <div className="font-semibold text-sm text-slate-900">{r.attendanceDate}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {formatWibTime(r.clockInAt)} - {formatWibTime(r.clockOutAt)} • Durasi:{" "}
                  {formatMinutesToHHMM(r.durationMinutes)}
                </div>
                {r.adminNote && (
                  <div className="text-[11px] text-amber-700 mt-1">Catatan: {r.adminNote}</div>
                )}
              </div>
              <StatusBadge status={r.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
