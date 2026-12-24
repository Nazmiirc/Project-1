"use client";

const BADGE_MAP = {
  OPEN: { label: "Sedang Bekerja", cls: "bg-purple-100 text-purple-800 border-purple-200" },
  PRESENT: { label: "Hadir", cls: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  INCOMPLETE: { label: "Belum Absen Pulang", cls: "bg-rose-100 text-rose-800 border-rose-200" },
  UNDER_HOURS: { label: "Kurang Jam", cls: "bg-amber-100 text-amber-800 border-amber-200" },
  SICK: { label: "Sakit", cls: "bg-purple-100 text-purple-800 border-purple-200" },
  PERMIT: { label: "Izin", cls: "bg-indigo-100 text-indigo-800 border-indigo-200" },
  ALPHA: { label: "Tanpa Keterangan", cls: "bg-slate-200 text-slate-800 border-slate-300" },
};

export default function StatusBadge({ status }) {
  const cfg = BADGE_MAP[status] || {
    label: status || "-",
    cls: "bg-slate-100 text-slate-700 border-slate-200",
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cfg.cls}`}
    >
      {cfg.label}
    </span>
  );
}
