"use client";

import { useCallback, useEffect, useState } from "react";

export default function SuperAdminsPage() {
  const [admins, setAdmins] = useState([]);
  const [form, setForm] = useState({
    nip: "",
    name: "",
    email: "",
    password: "",
    role: "admin",
  });
  const [msg, setMsg] = useState("");

  const loadAdmins = useCallback(async () => {
    const res = await fetch("/api/super/admins");
    const json = await res.json();
    setAdmins(json.data || []);
  }, []);

  useEffect(() => {
    loadAdmins();
  }, [loadAdmins]);

  async function handleCreate(e) {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/super/admins", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    if (!res.ok) {
      setMsg(json.error || "Gagal menambah admin.");
    } else {
      setForm({ nip: "", name: "", email: "", password: "", role: "admin" });
      await loadAdmins();
    }
  }

  async function handleRoleChange(id, role) {
    const res = await fetch(`/api/super/admins/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    const json = await res.json();
    if (!res.ok) setMsg(json.error || "Gagal mengubah role.");
    await loadAdmins();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Manajemen Akun & Role Admin</h1>
        <p className="text-sm text-slate-500">Kelola akun Admin dan Super Admin sistem</p>
      </div>

      {msg && (
        <div className="p-3 rounded-lg bg-teal-50 border border-teal-200 text-teal-800 text-sm">
          {msg}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-6 gap-2"
      >
        <input
          required
          placeholder="NIP"
          value={form.nip}
          onChange={(e) => setForm({ ...form, nip: e.target.value })}
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
        />
        <input
          required
          placeholder="Nama"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
        />
        <input
          required
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
        />
        <input
          required
          type="password"
          minLength={6}
          placeholder="Password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
        />
        <select
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
        >
          <option value="admin">Admin</option>
          <option value="super_admin">Super Admin</option>
        </select>
        <button type="submit" className="px-3 py-1.5 rounded-lg bg-teal-700 text-white text-sm font-medium">
          + Tambah Admin
        </button>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">NIP</th>
              <th className="px-4 py-3">Nama & Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3 text-right">Ubah Role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {admins.map((a) => (
              <tr key={a.id}>
                <td className="px-4 py-3 font-mono text-xs">{a.nip}</td>
                <td className="px-4 py-3">
                  <div className="font-medium">{a.name}</div>
                  <div className="text-xs text-slate-500">{a.email}</div>
                </td>
                <td className="px-4 py-3 font-mono text-xs">{a.role}</td>
                <td className="px-4 py-3 text-right">
                  <select
                    value={a.role}
                    onChange={(e) => handleRoleChange(a.id, e.target.value)}
                    className="px-2 py-1 rounded border border-slate-300 text-xs"
                  >
                    <option value="admin">admin</option>
                    <option value="super_admin">super_admin</option>
                    <option value="employee">employee (demosi)</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
