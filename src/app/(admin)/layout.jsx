"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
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
import ThemeButton from "@/components/ui/ThemeButton";

export default function AdminLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [collapsed, setCollapsed] = useState(false);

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
      <div className="grid min-h-screen place-items-center p-6" aria-busy="true">
        <div className="w-full max-w-sm space-y-3">
          <div className="skeleton mx-auto h-8 w-3/4" />
          <div className="skeleton h-4 w-full" />
          <div className="skeleton h-4 w-5/6" />
        </div>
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

  const sidebarToggle = (
    <button
      type="button"
      onClick={() => setCollapsed((value) => !value)}
      aria-label={collapsed ? "Buka sidebar" : "Tutup sidebar"}
      title={collapsed ? "Buka sidebar" : "Tutup sidebar"}
      aria-expanded={!collapsed}
      className="hidden h-8 w-8 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 md:grid dark:border-white/10 dark:bg-white/5 dark:text-purple-200 dark:hover:bg-white/10"
    >
      {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
    </button>
  );

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-transparent">
      <aside
        className="sidebar-shell relative min-w-0 shrink-0 overflow-hidden bg-white text-slate-800 flex flex-col transition-[width] duration-300 ease-out dark:bg-[#151122] dark:text-slate-100"
        style={{ "--sidebar-w": collapsed ? "5rem" : "18rem" }}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(65%_100%_at_50%_0%,rgba(124,58,237,.16),transparent_70%)] dark:bg-[radial-gradient(65%_100%_at_50%_0%,rgba(124,58,237,.5),transparent_70%)]" />

        <div className="relative p-4 border-b border-slate-200 dark:border-white/10">
          {!collapsed ? (
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 text-white shadow-lg shadow-purple-900/40">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold tracking-tight text-slate-800 dark:text-slate-100">Absensi</div>
                  <div className="text-[11px] text-slate-500 dark:text-purple-200/70">Panel Supervisi</div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <Link
                  href="/"
                  className="text-[11px] px-2.5 py-1.5 rounded-xl bg-purple-50 text-purple-700 hover:bg-purple-100 flex items-center gap-1 dark:bg-purple-900/70 dark:text-purple-200 dark:hover:bg-purple-800/80"
                  title="Mode Karyawan"
                >
                  <Clock className="w-3.5 h-3.5" />
                  Absen
                </Link>
                {sidebarToggle}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center py-1">{sidebarToggle}</div>
          )}

          {!collapsed && (
            <div className="mt-4 flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-white/10 dark:bg-white/5">
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-purple-400 to-indigo-500 text-xs font-bold text-white">
                {(user?.name || "?").slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-slate-700 dark:text-slate-100">
                  {user?.name}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-purple-200/60">
                  {String(user?.role || "").replace("_", " ")}
                </div>
              </div>
            </div>
          )}
        </div>

        <nav className="relative p-3 space-y-1 flex-1 overflow-y-auto">
          <div className={`text-[11px] uppercase tracking-wider text-slate-500 dark:text-purple-200/60 px-3 py-1 ${collapsed ? "md:hidden" : ""}`}>
            Operasional
          </div>
          {adminNav.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                title={item.label}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition ${
                  collapsed ? "md:justify-center md:px-2" : ""
                } ${
                  active
                    ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-900/40"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className={collapsed ? "md:hidden" : ""}>{item.label}</span>
              </Link>
            );
          })}

          {user?.role === "super_admin" && (
            <>
              <div className={`text-[11px] uppercase tracking-wider text-slate-500 dark:text-purple-200/60 px-3 pt-4 pb-1 ${collapsed ? "md:hidden" : ""}`}>
                Super Admin
              </div>
              {superNav.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-label={item.label}
                    title={item.label}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition ${
                      collapsed ? "md:justify-center md:px-2" : ""
                    } ${
                      active
                        ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-900/40"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className={collapsed ? "hidden" : ""}>{item.label}</span>
                  </Link>
                );
              })}
            </>
          )}
        </nav>

        <div className="relative p-3 border-t border-slate-200 dark:border-white/10">
          <div className={`mb-2 flex ${collapsed ? "md:justify-center" : ""}`}>
            <ThemeButton collapsed={collapsed} />
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Keluar"
            aria-label="Keluar"
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white ${
              collapsed ? "md:justify-center md:px-0" : ""
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span className={collapsed ? "md:hidden" : ""}>Keluar</span>
          </button>
        </div>
      </aside>

      <main key={pathname} className="flex-1 animate-fade-in p-4 md:p-6 overflow-x-auto">
        {children}
      </main>
    </div>
  );
}
