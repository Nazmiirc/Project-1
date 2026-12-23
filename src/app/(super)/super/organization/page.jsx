"use client";

import { useCallback, useEffect, useState } from "react";
import { Building2, RefreshCw } from "lucide-react";

export default function SuperOrganizationPage() {
  const [buildings, setBuildings] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [groups, setGroups] = useState([]);
  const [msg, setMsg] = useState("");

  const [bForm, setBForm] = useState({
    name: "",
    latitude: "-6.2",
    longitude: "106.8",
    radius_meters: 150,
  });
  const [dForm, setDForm] = useState({ building_id: "", name: "" });
  const [gForm, setGForm] = useState({ division_id: "", name: "" });

  const loadAll = useCallback(async () => {
    const [b, d, g] = await Promise.all([
      fetch("/api/super/buildings").then((r) => r.json()),
      fetch("/api/super/divisions").then((r) => r.json()),
      fetch("/api/super/groups").then((r) => r.json()),
    ]);
    setBuildings(b.data || []);
    setDivisions(d.data || []);
    setGroups(g.data || []);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function addBuilding(e) {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/super/buildings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bForm),
    });
    if (res.ok) {
      setBForm({ name: "", latitude: "-6.2", longitude: "106.8", radius_meters: 150 });
      await loadAll();
    } else {
      const j = await res.json();
      setMsg(j.error || "Gagal menambah gedung.");
    }
  }

  async function toggleQr(b) {
    await fetch(`/api/super/buildings/${b.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ qr_enabled: !b.qrEnabled }),
    });
    await loadAll();
  }

  async function rotateSecret(b) {
    const res = await fetch(`/api/super/buildings/${b.id}/rotate-qr-secret`, { method: "POST" });
    const j = await res.json();
    setMsg(j.message || j.error);
  }

  async function addDivision(e) {
    e.preventDefault();
    const res = await fetch("/api/super/divisions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dForm),
    });
    if (res.ok) {
      setDForm({ building_id: "", name: "" });
      await loadAll();
    }
  }

  async function addGroup(e) {
    e.preventDefault();
    const res = await fetch("/api/super/groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(gForm),
    });
    if (res.ok) {
      setGForm({ division_id: "", name: "" });
      await loadAll();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Master Gedung, Divisi & Group</h1>
        <p className="text-sm text-slate-500">
          Kelola koordinat GPS, radius, saklar QR Dinamis per gedung, serta struktur divisi & group
        </p>
      </div>

      {msg && (
        <div className="p-3 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 text-sm">
          {msg}
        </div>
      )}

      {/* Buildings */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <h2 className="font-semibold text-slate-900 flex items-center gap-2">
          <Building2 className="w-4 h-4 text-sky-600" />
          Master Gedung
        </h2>

        <form onSubmit={addBuilding} className="grid grid-cols-1 sm:grid-cols-5 gap-2">
          <input
            required
            placeholder="Nama Gedung"
            value={bForm.name}
            onChange={(e) => setBForm({ ...bForm, name: e.target.value })}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
          />
          <input
            required
            type="number"
            step="any"
            placeholder="Latitude"
            value={bForm.latitude}
            onChange={(e) => setBForm({ ...bForm, latitude: e.target.value })}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
          />
          <input
            required
            type="number"
            step="any"
            placeholder="Longitude"
            value={bForm.longitude}
            onChange={(e) => setBForm({ ...bForm, longitude: e.target.value })}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
          />
          <input
            required
            type="number"
            placeholder="Radius (m)"
            value={bForm.radius_meters}
            onChange={(e) => setBForm({ ...bForm, radius_meters: e.target.value })}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
          />
          <button type="submit" className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-sm font-medium">
            + Gedung
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-3 py-2">Gedung</th>
                <th className="px-3 py-2">Koordinat</th>
                <th className="px-3 py-2">Radius</th>
                <th className="px-3 py-2">QR Dinamis</th>
                <th className="px-3 py-2 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {buildings.map((b) => (
                <tr key={b.id}>
                  <td className="px-3 py-2 font-medium">{b.name}</td>
                  <td className="px-3 py-2 font-mono text-xs">
                    {b.latitude}, {b.longitude}
                  </td>
                  <td className="px-3 py-2 text-xs">{b.radiusMeters} m</td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => toggleQr(b)}
                      className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        b.qrEnabled
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {b.qrEnabled ? "Aktif" : "Nonaktif"}
                    </button>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => rotateSecret(b)}
                      className="px-2 py-1 rounded border border-slate-200 text-xs inline-flex items-center gap-1 hover:bg-slate-50"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Rotate QR Secret
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Divisions & Groups */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <h2 className="font-semibold text-slate-900">Master Divisi</h2>
          <form onSubmit={addDivision} className="flex gap-2">
            <select
              required
              value={dForm.building_id}
              onChange={(e) => setDForm({ ...dForm, building_id: e.target.value })}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm flex-1"
            >
              <option value="">Pilih Gedung</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
            <input
              required
              placeholder="Nama Divisi"
              value={dForm.name}
              onChange={(e) => setDForm({ ...dForm, name: e.target.value })}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm flex-1"
            />
            <button type="submit" className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-sm">
              + Divisi
            </button>
          </form>
          <ul className="divide-y divide-slate-100 text-sm">
            {divisions.map((d) => (
              <li key={d.id} className="py-2 flex justify-between">
                <span className="font-medium">{d.name}</span>
                <span className="text-xs text-slate-500">{d.buildingName}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <h2 className="font-semibold text-slate-900">Master Group</h2>
          <form onSubmit={addGroup} className="flex gap-2">
            <select
              required
              value={gForm.division_id}
              onChange={(e) => setGForm({ ...gForm, division_id: e.target.value })}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm flex-1"
            >
              <option value="">Pilih Divisi</option>
              {divisions.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <input
              required
              placeholder="Nama Group"
              value={gForm.name}
              onChange={(e) => setGForm({ ...gForm, name: e.target.value })}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm flex-1"
            />
            <button type="submit" className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-sm">
              + Group
            </button>
          </form>
          <ul className="divide-y divide-slate-100 text-sm">
            {groups.map((g) => (
              <li key={g.id} className="py-2 flex justify-between">
                <span className="font-medium">{g.name}</span>
                <span className="text-xs text-slate-500">{g.divisionName}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
