"use client";

import { useEffect, useState } from "react";
import { formatWibDateTime } from "@/lib/time";

export default function SuperAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [action, setAction] = useState("ALL");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (action !== "ALL") params.set("action", action);

    fetch(`/api/super/audit-logs?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => setLogs(d.data || []))
      .finally(() => setLoading(false));
  }, [action]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Audit Log (Append-Only)</h1>
          <p className="text-sm text-slate-500">
            Catatan permanen seluruh perubahan manual oleh Admin & Super Admin
          </p>
        </div>
        <select
          value={action}
          onChange={(e) => setAction(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
        >
          <option value="ALL">Semua Aksi</option>
          <option value="OVERRIDE_CLOCK_OUT">OVERRIDE_CLOCK_OUT</option>
          <option value="EDIT_TIME">EDIT_TIME</option>
          <option value="CREATE_STATUS">CREATE_STATUS</option>
          <option value="MANUAL_ENTRY">MANUAL_ENTRY</option>
        </select>
      </div>

      <div className="glass-soft overflow-hidden">
        {loading ? (
          <div className="divide-y divide-slate-100" aria-busy="true" aria-label="Memuat audit log">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="grid grid-cols-5 gap-4 px-4 py-3">
                <div className="skeleton h-4 w-24" />
                <div className="skeleton h-4 w-32" />
                <div className="skeleton h-4 w-28" />
                <div className="skeleton h-4 w-24" />
                <div className="skeleton h-4 w-20" />
              </div>
            ))}
          </div>
        ) : logs.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">Belum ada catatan audit.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Waktu (WIB)</th>
                  <th className="px-4 py-3">Pelaku (Admin)</th>
                  <th className="px-4 py-3">Karyawan</th>
                  <th className="px-4 py-3">Aksi</th>
                  <th className="px-4 py-3">Alasan Wajib</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      {formatWibDateTime(l.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-medium">{l.actorName}</div>
                      <div className="text-slate-400">{l.actorNip}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-medium">{l.targetUserName}</div>
                      <div className="text-slate-400">
                        {l.targetUserNip} • {l.attendanceDate}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{l.action}</td>
                    <td className="px-4 py-3 text-xs text-slate-700">{l.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
