"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, KeyRound, Plus, Upload, X } from "lucide-react";

export default function AdminEmployeesPage() {
  const [employees, setEmployees] = useState([]);
  const [org, setOrg] = useState({ buildings: [], divisions: [], groups: [] });
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState("");
  const [importFile, setImportFile] = useState(null);
  const [importResult, setImportResult] = useState(null);
  const [msg, setMsg] = useState("");

  const [form, setForm] = useState({
    nip: "",
    name: "",
    email: "",
    password: "",
    building_id: "",
    division_id: "",
    group_id: "",
    work_duration_minutes: 540,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    const [empRes, orgRes] = await Promise.all([
      fetch(`/api/admin/employees?${params.toString()}`).then((r) => r.json()),
      fetch("/api/organization").then((r) => r.json()),
    ]);
    setEmployees(empRes.data || []);
    setOrg(orgRes || { buildings: [], divisions: [], groups: [] });
    setLoading(false);
  }, [q]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreate(e) {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/admin/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        building_id: form.building_id ? Number(form.building_id) : null,
        division_id: form.division_id ? Number(form.division_id) : null,
        group_id: form.group_id ? Number(form.group_id) : null,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setMsg(json.error || "Gagal menambah karyawan.");
    } else {
      setCreateOpen(false);
      setForm({
        nip: "",
        name: "",
        email: "",
        password: "",
        building_id: "",
        division_id: "",
        group_id: "",
        work_duration_minutes: 540,
      });
      await loadData();
    }
  }

  async function handleToggleActive(emp) {
    await fetch(`/api/admin/employees/${emp.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !emp.isActive }),
    });
    await loadData();
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    const res = await fetch(`/api/admin/employees/${resetTarget.id}/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ new_password: newPassword }),
    });
    const json = await res.json();
    if (res.ok) {
      setResetTarget(null);
      setNewPassword("");
      setMsg(json.message);
    } else {
      setMsg(json.error || "Gagal reset password.");
    }
  }

  async function handleBulkImport(e) {
    e.preventDefault();
    if (!importFile) return;
    const fd = new FormData();
    fd.append("file", importFile);
    const res = await fetch("/api/admin/employees/import", {
      method: "POST",
      body: fd,
    });
    const json = await res.json();
    setImportResult(json);
    await loadData();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Data Karyawan</h1>
          <p className="text-sm text-slate-500">Kelola akun karyawan, penempatan unit, & impor massal</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/api/admin/employees/import/template"
            className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            Template Excel
          </a>
          <button
            type="button"
            onClick={() => {
              setImportResult(null);
              setImportOpen(true);
            }}
            className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium flex items-center gap-1.5"
          >
            <Upload className="w-4 h-4" />
            Impor Massal
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Tambah Karyawan
          </button>
        </div>
      </div>

      {msg && (
        <div className="p-3 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 text-sm">
          {msg}
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-3">
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cari NIP, nama, atau email..."
          className="w-full max-w-sm px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
        />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Memuat data karyawan...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">NIP</th>
                  <th className="px-4 py-3">Nama & Email</th>
                  <th className="px-4 py-3">Penempatan</th>
                  <th className="px-4 py-3">Wajib Kerja</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map((emp) => (
                  <tr key={emp.id}>
                    <td className="px-4 py-3 font-mono text-xs">{emp.nip}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{emp.name}</div>
                      <div className="text-xs text-slate-500">{emp.email}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {emp.buildingName || "-"} • {emp.divisionName || "-"} • {emp.groupName || "-"}
                    </td>
                    <td className="px-4 py-3 text-xs">{emp.workDurationMinutes} menit</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          emp.isActive
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {emp.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setResetTarget(emp);
                          setNewPassword("");
                        }}
                        className="px-2.5 py-1 rounded border border-slate-200 text-xs inline-flex items-center gap-1 hover:bg-slate-50"
                      >
                        <KeyRound className="w-3 h-3" />
                        Reset PW
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(emp)}
                        className="px-2.5 py-1 rounded border border-slate-200 text-xs hover:bg-slate-50"
                      >
                        {emp.isActive ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form onSubmit={handleCreate} className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">Tambah Karyawan</h3>
              <button type="button" onClick={() => setCreateOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <input
              required
              placeholder="NIP"
              value={form.nip}
              onChange={(e) => setForm({ ...form, nip: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <input
              required
              placeholder="Nama Lengkap"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <input
              required
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <input
              required
              type="password"
              minLength={6}
              placeholder="Password Awal"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <select
              value={form.building_id}
              onChange={(e) => setForm({ ...form, building_id: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            >
              <option value="">Pilih Gedung</option>
              {org.buildings.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
            <select
              value={form.division_id}
              onChange={(e) => setForm({ ...form, division_id: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            >
              <option value="">Pilih Divisi</option>
              {org.divisions.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <select
              value={form.group_id}
              onChange={(e) => setForm({ ...form, group_id: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            >
              <option value="">Pilih Group</option>
              {org.groups.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium"
            >
              Simpan Karyawan
            </button>
          </form>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form onSubmit={handleResetPassword} className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">Reset Password: {resetTarget.name}</h3>
              <button type="button" onClick={() => setResetTarget(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <input
              type="password"
              required
              minLength={6}
              placeholder="Password baru minimal 6 karakter"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium"
            >
              Reset Password
            </button>
          </form>
        </div>
      )}

      {/* Bulk Import Modal */}
      {importOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form onSubmit={handleBulkImport} className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">Impor Massal Karyawan (.xlsx / .csv)</h3>
              <button type="button" onClick={() => setImportOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <input
              type="file"
              accept=".xlsx,.csv"
              required
              onChange={(e) => setImportFile(e.target.files?.[0] || null)}
              className="w-full text-sm"
            />
            {importResult && (
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                <div>Total Baris: {importResult.total_rows}</div>
                <div className="text-emerald-700">Berhasil: {importResult.success_count}</div>
                <div className="text-rose-700">Gagal: {importResult.failed_count}</div>
              </div>
            )}
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium"
            >
              Mulai Impor
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
