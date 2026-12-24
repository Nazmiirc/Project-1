"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Building2,
  ClipboardList,
  Clock,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  QrCode,
  ScrollText,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";

export default function AdminLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    fetch("/api/attendances/active")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d?.user || !["admin", "super_admin"].includes(d.user.role)) {
          router.replace("/");
          return;
        }
        setUser(d.user);
      })
      .catch(() => router.replace("/login"))
      .finally(() => setChecking(false));
  }, [router]);

  async function handleLogout() {
    await authClient.signOut();
    router.push("/login");
    router.refresh();
  }

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
        Memuat panel admin...
      </div>
    );
  }

  const adminNav = [
    { href: "/admin", label: "Dashboard Harian", icon: LayoutDashboard },
    { href: "/admin/attendances", label: "Monitoring Absensi", icon: ClipboardList },
    { href: "/admin/employees", label: "Data Karyawan", icon: Users },
    { href: "/admin/reports", label: "Laporan Excel", icon: FileSpreadsheet },
  ];

  const superNav = [
    { href: "/super/organization", label: "Master Role Karyawan", icon: Building2 },
    { href: "/super/admins", label: "Akun & Role Admin", icon: ShieldCheck },
    { href: "/super/settings", label: "Pengaturan Global", icon: Settings },
    { href: "/super/audit-logs", label: "Audit Log", icon: ScrollText },
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-transparent">
      <aside className="relative w-full md:w-72 overflow-hidden bg-[#151122] text-slate-100 flex flex-col shrink-0">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(65%_100%_at_50%_0%,rgba(124,58,237,.5),transparent_70%)]" />

        <div className="relative p-5 border-b border-white/10">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 text-white shadow-lg shadow-purple-900/40">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold tracking-tight">Absensi</div>
                <div className="text-[11px] text-purple-200/70">Panel Supervisi</div>
              </div>
            </div>
            <Link
              href="/"
              className="text-[11px] px-2.5 py-1.5 rounded-xl bg-purple-900/70 text-purple-200 hover:bg-purple-800/80 flex items-center gap-1"
              title="Mode Karyawan"
            >
              <Clock className="w-3.5 h-3.5" />
              Absen
            </Link>
          </div>

          <div className="mt-4 flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-purple-400 to-indigo-500 text-xs font-bold text-white">
              {(user?.name || "?").slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold">{user?.name}</div>
              <div className="text-[10px] text-purple-200/60">
                {String(user?.role || "").replace("_", " ")}
              </div>
            </div>
          </div>
        </div>

        <nav className="relative p-3 space-y-1 flex-1 overflow-y-auto">
          <div className="text-[11px] uppercase tracking-wider text-purple-200/60 px-3 py-1">
            Operasional
          </div>
          {adminNav.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition ${
                  active
                    ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-900/40"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}

          {user?.role === "super_admin" && (
            <>
              <div className="text-[11px] uppercase tracking-wider text-purple-200/60 px-3 pt-4 pb-1">
                Super Admin
              </div>
              {superNav.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition ${
                      active
                        ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-900/40"
                        : "text-slate-300 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </Link>
                );
              })}
            </>
          )}
        </nav>

        <div className="relative p-3 border-t border-white/10">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <LogOut className="w-4 h-4" />
            Keluar
          </button>
        </div>
      </aside>

      <main className="flex-1 p-4 md:p-6 overflow-x-auto">{children}</main>
    </div>
  );
}
