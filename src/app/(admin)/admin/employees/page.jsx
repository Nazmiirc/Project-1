"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, KeyRound, Plus, Briefcase, ShieldCheck, Upload, X } from "lucide-react";

export default function AdminEmployeesPage() {
  const [employees, setEmployees] = useState([]);
  const [roles, setRoles] = useState([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState("");
  const [importFile, setImportFile] = useState(null);
  const [importResult, setImportResult] = useState(null);
  const [msg, setMsg] = useState("");
  const [me, setMe] = useState(null);
  const [roleTarget, setRoleTarget] = useState(null);
  const [roleForm, setRoleForm] = useState("employee");
  const [roleError, setRoleError] = useState("");
  const [roleLoading, setRoleLoading] = useState(false);
  const [jobTarget, setJobTarget] = useState(null);
  const [jobForm, setJobForm] = useState("");
  const [jobError, setJobError] = useState("");
  const [jobLoading, setJobLoading] = useState(false);

  const [form, setForm] = useState({
    nip: "",
    name: "",
    email: "",
    password: "",
    job_role_id: "",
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
    setRoles(orgRes?.roles || []);
    setLoading(false);
  }, [q]);

  useEffect(() => {
    fetch("/api/attendances/active")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setMe(d?.user || null))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openRoleEditor(emp) {
    setRoleTarget(emp);
    setRoleForm(emp.role);
    setRoleError("");
  }

  async function handleRoleSubmit(e) {
    e.preventDefault();
    if (!roleTarget) return;
    if (roleTarget.id === me?.id) {
      setRoleError("Akun tidak boleh mengubah role dirinya sendiri.");
      return;
    }
    setRoleLoading(true);
    setRoleError("");
    const res = await fetch(`/api/admin/employees/${roleTarget.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: roleForm }),
    });
    const json = await res.json();
    setRoleLoading(false);
    if (!res.ok) {
      setRoleError(json.error || "Gagal mengubah role.");
      return;
    }
    setMsg(`Role ${roleTarget.name} diubah menjadi ${roleForm}.`);
    setRoleTarget(null);
    await loadData();
  }

  function openJobEditor(emp) {
    setJobTarget(emp);
    setJobForm(emp.jobRoleId ? String(emp.jobRoleId) : "");
    setJobError("");
  }

  async function handleJobSubmit(e) {
    e.preventDefault();
    if (!jobTarget) return;
    setJobLoading(true);
    setJobError("");
    const res = await fetch(`/api/admin/employees/${jobTarget.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ job_role_id: jobForm ? Number(jobForm) : null }),
    });
    const json = await res.json();
    setJobLoading(false);
    if (!res.ok) {
      setJobError(json.error || "Gagal mengubah jabatan.");
      return;
    }
    setMsg(`Jabatan ${jobTarget.name} diubah.`);
    setJobTarget(null);
    await loadData();
  }

  async function handleCreate(e) {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/admin/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        job_role_id: form.job_role_id ? Number(form.job_role_id) : null,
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
        job_role_id: "",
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
          <p className="text-sm text-slate-500">Kelola akun karyawan, role, & impor massal</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/api/admin/employees/import/template"
            className="px-3 py-2 rounded-lg border border-slate-200/80 bg-white/70 backdrop-blur-md text-sm font-medium flex items-center gap-1.5"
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
            className="px-3 py-2 rounded-lg border border-slate-200/80 bg-white/70 backdrop-blur-md text-sm font-medium flex items-center gap-1.5"
          >
            <Upload className="w-4 h-4" />
            Impor Massal
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="px-4 py-2 rounded-lg bg-purple-700 text-white text-sm font-medium flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Tambah Karyawan
          </button>
        </div>
      </div>

      {msg && (
        <div className="p-3 rounded-lg bg-purple-50 border border-purple-200 text-purple-800 text-sm">
          {msg}
        </div>
      )}

      <div className="glass-soft p-3">
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cari NIP, nama, atau email..."
          className="field max-w-sm"
        />
      </div>

      <div className="glass-soft overflow-hidden">
        {loading ? (
          <div className="divide-y divide-slate-100" aria-busy="true" aria-label="Memuat data karyawan">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="grid grid-cols-7 gap-4 px-4 py-3">
                <div className="skeleton h-4 w-16" />
                <div className="skeleton h-4 w-32" />
                <div className="skeleton h-4 w-24" />
                <div className="skeleton h-4 w-16" />
                <div className="skeleton h-4 w-20" />
                <div className="skeleton h-6 w-20 justify-self-end rounded-full" />
                <div className="skeleton h-6 w-16 justify-self-end rounded" />
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">NIP</th>
                  <th className="px-4 py-3">Nama & Email</th>
                  <th className="px-4 py-3">Jabatan</th>
                  <th className="px-4 py-3">Akses</th>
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
                    <td className="px-4 py-3 text-xs text-slate-700 font-medium">
                      <div className="flex items-center gap-1.5">
                        <span>{emp.jobRoleName || "-"}</span>
                        {me?.role === "super_admin" && (
                          <button
                            type="button"
                            onClick={() => openJobEditor(emp)}
                            title="Ubah jabatan"
                            className="inline-flex items-center rounded-md p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-purple-700"
                          >
                            <Briefcase className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                          emp.role === "super_admin"
                            ? "bg-amber-100 text-amber-800"
                            : emp.role === "admin"
                              ? "bg-sky-100 text-sky-800"
                              : "bg-slate-100 text-slate-700"
                        }`}>
                          {emp.role === "super_admin"
                            ? "Super Admin"
                            : emp.role === "admin"
                              ? "Admin"
                              : "Employee"}
                        </span>
                        <button
                          type="button"
                          onClick={() => openRoleEditor(emp)}
                          disabled={me?.role !== "super_admin" || emp.id === me?.id}
                          title={
                            me?.role !== "super_admin"
                              ? "Hanya super admin yang boleh mengubah role"
                              : "Akun tidak boleh mengubah role dirinya sendiri"
                          }
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ShieldCheck className="h-3 w-3" />
                          Ubah
                        </button>
                      </div>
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

      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleCreate} className="glass max-w-md w-full p-5 space-y-3">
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
              value={form.job_role_id}
              onChange={(e) => setForm({ ...form, job_role_id: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            >
              <option value="">Pilih Role</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-purple-700 text-white text-sm font-medium"
            >
              Simpan Karyawan
            </button>
          </form>
        </div>
      )}

      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleResetPassword} className="glass max-w-sm w-full p-5 space-y-4">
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
              className="w-full py-2.5 rounded-lg bg-purple-700 text-white text-sm font-medium"
            >
              Reset Password
            </button>
          </form>
        </div>
      )}

      {roleTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
        <form onSubmit={handleRoleSubmit} className="glass w-full max-w-sm space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">Ubah Role: {roleTarget.name}</h3>
            <button type="button" onClick={() => setRoleTarget(null)}>
              <X className="h-5 w-5 text-slate-400" />
            </button>
          </div>

          <p className="text-xs text-slate-600">
            NIP {roleTarget.nip} · Jabatan: {roleTarget.jobRoleName || "-"}
          </p>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Role akun</label>
            <select
              value={roleForm}
              onChange={(e) => setRoleForm(e.target.value)}
              className="field"
            >
              <option value="employee">Employee</option>
              <option value="admin">Admin</option>
              {me?.role === "super_admin" && <option value="super_admin">Super Admin</option>}
            </select>
          </div>

          {roleError && (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{roleError}</div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setRoleTarget(null)}
              className="flex-1 rounded-xl border border-slate-200 bg-white/70 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-white"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={roleLoading}
              className="flex-1 rounded-xl bg-purple-700 px-3 py-2 text-sm font-semibold text-white transition hover:bg-purple-800 disabled:opacity-60"
            >
              {roleLoading ? "Menyimpan..." : "Simpan"}
            </button>
          </div>

          <p className="text-xs text-slate-500">
            Super admin hanya dapat diberikan oleh super admin. Perubahan berlaku langsung.
          </p>
        </form>
        </div>
      )}

      {jobTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleJobSubmit} className="glass w-full max-w-sm space-y-4 p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">Ubah Jabatan: {jobTarget.name}</h3>
              <button type="button" onClick={() => setJobTarget(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              NIP {jobTarget.nip} · Jabatan sekarang: {jobTarget.jobRoleName || "belum ditentukan"}
            </p>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Jabatan</label>
              <select
                value={jobForm}
                onChange={(e) => setJobForm(e.target.value)}
                className="field"
              >
                <option value="">Belum ditentukan</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            {jobError && (
              <div className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{jobError}</div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setJobTarget(null)}
                className="flex-1 rounded-xl border border-slate-200 bg-white/70 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-white"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={jobLoading}
                className="flex-1 rounded-xl bg-purple-700 px-3 py-2 text-sm font-semibold text-white transition hover:bg-purple-800 disabled:opacity-60"
              >
                {jobLoading ? "Menyimpan..." : "Simpan"}
              </button>
            </div>

            <p className="text-xs text-slate-500">Hanya super admin yang boleh mengubah jabatan.</p>
          </form>
        </div>
      )}

      {importOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleBulkImport} className="glass max-w-md w-full p-5 space-y-4">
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
              className="w-full py-2.5 rounded-lg bg-purple-700 text-white text-sm font-medium"
            >
              Mulai Impor
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
