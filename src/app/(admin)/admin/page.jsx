"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, ChevronRight, Clock, Users, UserX, X } from "lucide-react";
import { formatWibDateTime, toWibDateString } from "@/lib/time";

function initials(name) {
  return String(name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "?";
}

function Avatar({ name, imageUrl, size = "md" }) {
  const [error, setError] = useState(false);
  const sizes = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-12 w-12 text-base",
    xl: "h-20 w-20 text-2xl",
  };

  return (
    <div
      className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-purple-600 to-indigo-600 font-semibold text-white ${
        sizes[size] || sizes.md
      }`}
    >
      {!error && imageUrl ? (
        <img
          src={imageUrl}
          alt={`Foto ${name}`}
          className="h-full w-full object-cover"
          onError={() => setError(true)}
        />
      ) : (
        initials(name)
      )}
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-white/5">
      <div className="text-[11px] text-slate-500 dark:text-slate-400">{label}</div>
      <div className="mt-0.5 truncate text-sm font-medium text-slate-900 dark:text-white" title={value}>
        {value}
      </div>
    </div>
  );
}

function EmployeeProfileModal({ employee, onClose }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!mounted) return;
    function onKeyDown(event) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mounted, onClose]);

  if (!mounted || !employee) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="employee-profile-title"
        className="glass w-full max-w-md p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={employee.name} imageUrl={employee.imageUrl} size="xl" />
            <div className="min-w-0">
              <h2
                id="employee-profile-title"
                className="text-lg font-bold text-slate-900 dark:text-white"
              >
                {employee.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {employee.nip} · {employee.jobRoleName || "Belum ada jabatan"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup profil"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <Info
            label="Role"
            value={
              employee.role === "super_admin"
                ? "Super Admin"
                : employee.role === "admin"
                  ? "Admin"
                  : "Karyawan"
            }
          />
          <Info label="Status" value={employee.isActive ? "Aktif" : "Nonaktif"} />
          <Info label="Email" value={employee.email} />
          <Info
            label="Wajib kerja"
            value={`${Math.round((employee.workDurationMinutes ?? 540) / 60)} jam`}
          />
          <Info
            label="Bergabung"
            value={
              employee.createdAt
                ? new Date(employee.createdAt).toLocaleDateString("id-ID")
                : "-"
            }
          />
        </div>

        {employee.bio ? (
          <div className="mt-4 rounded-2xl bg-purple-50 p-3 dark:bg-purple-500/10">
            <p className="text-xs font-semibold text-purple-900 dark:text-purple-200">Bio</p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">
              {employee.bio}
            </p>
          </div>
        ) : (
          <p className="mt-4 text-xs text-slate-500">Belum ada bio.</p>
        )}

        <button type="button" onClick={onClose} className="btn-primary mt-4">
          Tutup
        </button>
      </div>
    </div>,
    document.body
  );
}

export default function AdminDashboardPage() {
  const [date, setDate] = useState(() => toWibDateString(new Date()));
  const [jobRoleId, setJobRoleId] = useState("");
  const [roles, setRoles] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [employees, setEmployees] = useState([]);
  const [employeesLoading, setEmployeesLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    fetch("/api/organization")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.roles) setRoles(d.roles);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ date });
    if (jobRoleId) params.set("job_role_id", jobRoleId);

    fetch(`/api/admin/dashboard?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => setDashboard(d))
      .finally(() => setLoading(false));
  }, [date, jobRoleId]);

  useEffect(() => {
    let cancelled = false;
    setEmployeesLoading(true);
    fetch("/api/admin/employees")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled) setEmployees(d?.data || []);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setEmployeesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selected) return;
    function onKeyDown(event) {
      if (event.key === "Escape") setSelected(null);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [selected]);

  const s = dashboard?.summary || {};
  const staleAlerts = dashboard?.stale_alerts || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Dashboard Harian</h1>
          <p className="text-sm text-slate-500">Ringkasan kehadiran WFO seluruh role karyawan</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
          />
          <select
            value={jobRoleId}
            onChange={(e) => setJobRoleId(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
          >
            <option value="">Semua Role</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="glass-soft p-4 space-y-3">
              <div className="skeleton h-3 w-16" />
              <div className="skeleton h-7 w-20" />
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="stagger grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="glass-soft p-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Total Karyawan</span>
                <Users className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-1">{s.total_employees ?? 0}</div>
            </div>

            <div className="glass-soft p-4">
              <div className="flex items-center justify-between text-xs text-emerald-600 font-medium">
                <span>Hadir (&gt;= 9 Jam)</span>
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div className="text-2xl font-bold text-emerald-700 mt-1">{s.present ?? 0}</div>
            </div>

            <div className="glass-soft p-4">
              <div className="flex items-center justify-between text-xs text-purple-600 font-medium">
                <span>Sedang Bekerja (OPEN)</span>
                <Clock className="w-4 h-4" />
              </div>
              <div className="text-2xl font-bold text-purple-700 mt-1">{s.open ?? 0}</div>
            </div>

            <div className="glass-soft border-rose-200 p-4">
              <div className="flex items-center justify-between text-xs text-rose-600 font-medium">
                <span>Alert Lupa Clock-Out</span>
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div className="text-2xl font-bold text-rose-700 mt-1">
                {s.stale_open_alerts ?? 0}
              </div>
            </div>

            <div className="glass-soft p-4">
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

          <div className="glass-soft overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-white/10">
              <div>
                <h2 className="font-semibold text-sm text-slate-900 dark:text-white">Karyawan</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Foto profil dan detail karyawan
                </p>
              </div>
              <Link
                href="/admin/employees"
                className="text-xs font-semibold text-purple-700 hover:underline dark:text-purple-300"
              >
                Kelola →
              </Link>
            </div>

            {employeesLoading ? (
              <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3 dark:border-white/10"
                  >
                    <div className="skeleton h-12 w-12 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <div className="skeleton h-4 w-28" />
                      <div className="skeleton h-3 w-20" />
                    </div>
                  </div>
                ))}
              </div>
            ) : employees.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">
                Belum ada karyawan.
              </div>
            ) : (
              <div className="max-h-[28rem] overflow-y-auto p-4">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {employees.slice(0, 24).map((emp) => (
                    <button
                      key={emp.id}
                      type="button"
                      onClick={() => setSelected(emp)}
                      className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3 text-left transition hover:border-purple-300 hover:bg-purple-50 dark:border-white/10 dark:hover:bg-purple-500/10"
                    >
                      <Avatar name={emp.name} imageUrl={emp.imageUrl} size="lg" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {emp.name}
                        </div>
                        <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                          {emp.nip} · {emp.jobRoleName || "Belum ada jabatan"}
                        </div>
                        <div
                          className={`mt-1 text-[11px] font-medium ${
                            emp.isActive
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {emp.isActive ? "Aktif" : "Nonaktif"}
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                    </button>
                  ))}
                </div>
                {employees.length > 24 && (
                  <p className="mt-3 text-center text-xs text-slate-500">
                    Menampilkan 24 dari {employees.length} karyawan.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="glass-soft overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-semibold text-sm text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-500" />
                Sesi Menggantung (Melewati {dashboard?.stale_session_hours || 16} Jam)
              </h2>
              <Link
                href="/admin/attendances?status=INCOMPLETE"
                className="text-xs text-purple-600 hover:underline font-medium"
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
                      <th className="px-4 py-2.5">Role</th>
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
                          {item.jobRoleName || "-"}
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

      {selected && (
        <EmployeeProfileModal employee={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}
