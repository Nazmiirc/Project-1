"use client";

import { useCallback, useEffect, useState } from "react";
import { Camera, MapPin, Plus, Search, Wrench, X } from "lucide-react";
import StatusBadge from "@/components/ui/StatusBadge";
import { formatMinutesToHHMM, formatWibTime, toWibDateString } from "@/lib/time";

export default function AdminAttendancesPage() {
  const today = toWibDateString(new Date());
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [jobRoleId, setJobRoleId] = useState("");
  const [status, setStatus] = useState("ALL");
  const [q, setQ] = useState("");

  const [roles, setRoles] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const [photoModal, setPhotoModal] = useState({ open: false, url: "", title: "", error: "" });
  const [overrideModal, setOverrideModal] = useState(null);
  const [manualModal, setManualModal] = useState(false);

  const [formState, setFormState] = useState({
    status: "UNDER_HOURS",
    reason: "",
    clock_in_at: "",
    clock_out_at: "",
    user_id: "",
    attendance_date: today,
  });
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/organization").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/admin/employees?is_active=true").then((r) => (r.ok ? r.json() : null)),
    ]).then(([orgData, empData]) => {
      if (orgData?.roles) setRoles(orgData.roles);
      if (empData?.data) setEmployees(empData.data);
    });
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ from, to });
    if (jobRoleId) params.set("job_role_id", jobRoleId);
    if (status && status !== "ALL") params.set("status", status);
    if (q.trim()) params.set("q", q.trim());

    try {
      const res = await fetch(`/api/admin/attendances?${params.toString()}`);
      const json = await res.json();
      setRows(json.data || []);
    } finally {
      setLoading(false);
    }
  }, [from, to, jobRoleId, status, q]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleViewPhoto(row) {
    setPhotoModal({ open: true, url: "", title: `${row.name} (${row.attendanceDate})`, error: "" });
    const res = await fetch(`/api/admin/attendances/${row.id}/photo`);
    const json = await res.json();
    if (!res.ok) {
      setPhotoModal((p) => ({ ...p, error: json.error || "Foto tidak tersedia." }));
    } else {
      setPhotoModal((p) => ({ ...p, url: json.url }));
    }
  }

  function openOverride(row, mode) {
    setModalError("");
    setFormState({
      status: mode === "override" ? "UNDER_HOURS" : row.status,
      reason: "",
      clock_in_at: row.clockInAt ? new Date(row.clockInAt).toISOString().slice(0, 16) : "",
      clock_out_at: row.clockOutAt ? new Date(row.clockOutAt).toISOString().slice(0, 16) : "",
      user_id: row.userId,
      attendance_date: row.attendanceDate,
    });
    setOverrideModal({ row, mode });
  }

  async function handleSubmitOverride(e) {
    e.preventDefault();
    setModalError("");
    setSubmitting(true);

    try {
      const { row, mode } = overrideModal;
      let res;
      if (mode === "override") {
        res = await fetch(`/api/admin/attendances/${row.id}/override-clock-out`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: formState.status,
            clock_out_at: formState.clock_out_at
              ? new Date(formState.clock_out_at).toISOString()
              : undefined,
            reason: formState.reason,
          }),
        });
      } else {
        res = await fetch(`/api/admin/attendances/${row.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: formState.status,
            clock_in_at: formState.clock_in_at
              ? new Date(formState.clock_in_at).toISOString()
              : null,
            clock_out_at: formState.clock_out_at
              ? new Date(formState.clock_out_at).toISOString()
              : null,
            reason: formState.reason,
          }),
        });
      }

      const json = await res.json();
      if (!res.ok) {
        setModalError(json.error || "Gagal menyimpan perubahan.");
      } else {
        setOverrideModal(null);
        await loadData();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitManual(e) {
    e.preventDefault();
    setModalError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/admin/attendances/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: formState.user_id,
          attendance_date: formState.attendance_date,
          status: formState.status,
          reason: formState.reason,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setModalError(json.error || "Gagal menyimpan status manual.");
      } else {
        setManualModal(false);
        await loadData();
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Monitoring & Kelola Absensi</h1>
          <p className="text-sm text-slate-500">
            Pantau log harian, foto selfie, koordinat GPS, serta lakukan Override/Sakit/Izin/Alpha
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setModalError("");
            setFormState({
              status: "SICK",
              reason: "",
              clock_in_at: "",
              clock_out_at: "",
              user_id: employees[0]?.id || "",
              attendance_date: today,
            });
            setManualModal(true);
          }}
          className="px-4 py-2 rounded-lg bg-purple-700 text-white text-sm font-medium flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Input Sakit / Izin / Alpha
        </button>
      </div>

      <div className="glass-soft p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
        />
        <input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
        />
        <select
          value={jobRoleId}
          onChange={(e) => setJobRoleId(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
        >
          <option value="">Semua Role</option>
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
        >
          <option value="ALL">Semua Status</option>
          <option value="OPEN">OPEN</option>
          <option value="PRESENT">Hadir</option>
          <option value="INCOMPLETE">Belum Clock-Out</option>
          <option value="UNDER_HOURS">Kurang Jam</option>
          <option value="SICK">Sakit</option>
          <option value="PERMIT">Izin</option>
          <option value="ALPHA">Alpha</option>
        </select>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari NIP / Nama"
            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-sm"
          />
        </div>
      </div>

      <div className="glass-soft overflow-hidden">
        {loading ? (
          <div className="divide-y divide-slate-100" aria-busy="true" aria-label="Memuat data absensi">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="grid grid-cols-6 gap-4 px-4 py-3">
                <div className="skeleton h-4 w-24" />
                <div className="skeleton h-4 w-32" />
                <div className="skeleton h-4 w-20" />
                <div className="skeleton h-4 w-28" />
                <div className="skeleton h-4 w-16" />
                <div className="skeleton h-6 w-20 justify-self-end rounded-full" />
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">Tidak ada data absensi.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Karyawan</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Masuk - Pulang</th>
                  <th className="px-4 py-3">Durasi</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Bukti</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 whitespace-nowrap">{r.attendanceDate}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{r.name}</div>
                      <div className="text-xs text-slate-500">{r.nip}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{r.jobRoleName || "-"}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs">
                      {formatWibTime(r.clockInAt)} - {formatWibTime(r.clockOutAt)}
                      <div className="text-[11px] text-slate-400">
                        {r.clockInDevice || "-"} • {r.inputSource === "admin_override" ? "Admin" : "Mandiri"}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-mono text-xs">
                      {formatMinutesToHHMM(r.durationMinutes)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge status={r.effectiveStatus || r.status} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {r.clockInPhotoPath && (
                          <button
                            type="button"
                            onClick={() => handleViewPhoto(r)}
                            className="p-1.5 rounded border border-slate-200 hover:bg-slate-100 text-slate-600"
                            title="Lihat Selfie"
                          >
                            <Camera className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {r.clockInLat != null && r.clockInLng != null && (
                          <a
                            href={`https://maps.google.com/?q=${r.clockInLat},${r.clockInLng}`}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded border border-slate-200 hover:bg-slate-100 text-purple-600"
                            title="Lihat Peta GPS"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right space-x-1.5">
                      {r.status === "OPEN" && (
                        <button
                          type="button"
                          onClick={() => openOverride(r, "override")}
                          className="px-2.5 py-1 rounded bg-amber-50 text-amber-700 border border-amber-200 text-xs font-medium"
                        >
                          Override Pulang
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openOverride(r, "edit")}
                        className="px-2.5 py-1 rounded bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium inline-flex items-center gap-1"
                      >
                        <Wrench className="w-3 h-3" />
                        Koreksi
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {photoModal.open && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="glass max-w-md w-full p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm text-slate-900">{photoModal.title}</h3>
              <button
                type="button"
                onClick={() => setPhotoModal({ open: false, url: "", title: "", error: "" })}
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            {photoModal.error ? (
              <div className="p-4 text-xs text-red-600 bg-red-50 rounded-lg">{photoModal.error}</div>
            ) : photoModal.url ? (
              <img src={photoModal.url} alt="Selfie Clock-In" className="w-full rounded-xl" />
            ) : (
              <div className="p-8 text-center text-xs text-slate-500">Memuat foto...</div>
            )}
          </div>
        </div>
      )}

      {overrideModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitOverride}
            className="glass max-w-md w-full p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">
                {overrideModal.mode === "override" ? "Tutup Sesi / Override" : "Koreksi Absensi"}
              </h3>
              <button type="button" onClick={() => setOverrideModal(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            {modalError && (
              <div className="p-2.5 rounded-lg bg-red-50 text-red-700 text-xs">{modalError}</div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select
                value={formState.status}
                onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                <option value="UNDER_HOURS">Kurang Jam (UNDER_HOURS)</option>
                <option value="PRESENT">Hadir (PRESENT)</option>
                <option value="SICK">Sakit (SICK)</option>
                <option value="PERMIT">Izin (PERMIT)</option>
                {overrideModal.mode === "edit" && <option value="ALPHA">Alpha (ALPHA)</option>}
              </select>
            </div>

            {overrideModal.mode === "edit" && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Jam Masuk (Opsional)
                </label>
                <input
                  type="datetime-local"
                  value={formState.clock_in_at}
                  onChange={(e) => setFormState({ ...formState, clock_in_at: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Jam Pulang (Opsional, default waktu server)
              </label>
              <input
                type="datetime-local"
                value={formState.clock_out_at}
                onChange={(e) => setFormState({ ...formState, clock_out_at: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Alasan Wajib (Tercatat di Audit Log) *
              </label>
              <textarea
                required
                minLength={3}
                rows={3}
                value={formState.reason}
                onChange={(e) => setFormState({ ...formState, reason: e.target.value })}
                placeholder="Contoh: Karyawan sakit di tengah shift, izin pulang cepat via WA."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOverrideModal(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-lg bg-purple-700 text-white text-sm font-medium disabled:opacity-50"
              >
                {submitting ? "Menyimpan..." : "Simpan & Catat Audit"}
              </button>
            </div>
          </form>
        </div>
      )}

      {manualModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitManual}
            className="glass max-w-md w-full p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">Input Status Non-Hadir / Manual</h3>
              <button type="button" onClick={() => setManualModal(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            {modalError && (
              <div className="p-2.5 rounded-lg bg-red-50 text-red-700 text-xs">{modalError}</div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Karyawan</label>
              <select
                required
                value={formState.user_id}
                onChange={(e) => setFormState({ ...formState, user_id: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.nip} - {emp.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal</label>
                <input
                  type="date"
                  required
                  value={formState.attendance_date}
                  onChange={(e) => setFormState({ ...formState, attendance_date: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                <select
                  value={formState.status}
                  onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  <option value="SICK">Sakit (SICK)</option>
                  <option value="PERMIT">Izin (PERMIT)</option>
                  <option value="ALPHA">Alpha (ALPHA)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Alasan Wajib (Audit Log) *
              </label>
              <textarea
                required
                minLength={3}
                rows={3}
                value={formState.reason}
                onChange={(e) => setFormState({ ...formState, reason: e.target.value })}
                placeholder="Contoh: Lapor sakit via WhatsApp ke HR."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setManualModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-lg bg-purple-700 text-white text-sm font-medium disabled:opacity-50"
              >
                {submitting ? "Menyimpan..." : "Simpan Status"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
