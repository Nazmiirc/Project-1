"use client";

import { useCallback, useEffect, useState } from "react";
import { Briefcase, Trash2 } from "lucide-react";

export default function SuperOrganizationPage() {
  const [roles, setRoles] = useState([]);
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");

  const loadRoles = useCallback(async () => {
    const res = await fetch("/api/super/job-roles");
    const json = await res.json();
    setRoles(json.data || []);
  }, []);

  useEffect(() => {
    loadRoles();
  }, [loadRoles]);

  async function addRole(e) {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/super/job-roles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const json = await res.json();
    if (res.ok) {
      setName("");
      await loadRoles();
    } else {
      setMsg(json.error || "Gagal menambah role.");
    }
  }

  async function deleteRole(id) {
    const res = await fetch(`/api/super/job-roles/${id}`, { method: "DELETE" });
    if (res.ok) await loadRoles();
  }

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Master Role Karyawan</h1>
        <p className="text-sm text-slate-500">
          Kelola daftar role pekerjaan (Dancer, Cameraman, MC, HR, Fotographer, Talent Manager)
        </p>
      </div>

      {msg && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {msg}
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <h2 className="font-semibold text-slate-900 flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-teal-600" />
          Daftar Role
        </h2>

        <form onSubmit={addRole} className="flex gap-2">
          <input
            required
            placeholder="Nama Role Baru"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm flex-1"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium"
          >
            + Tambah Role
          </button>
        </form>

        <ul className="divide-y divide-slate-100 text-sm">
          {roles.map((r) => (
            <li key={r.id} className="py-2.5 flex items-center justify-between">
              <span className="font-medium text-slate-800">{r.name}</span>
              <button
                type="button"
                onClick={() => deleteRole(r.id)}
                className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                title="Hapus Role"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
