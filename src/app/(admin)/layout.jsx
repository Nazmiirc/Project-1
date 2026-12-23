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
    { href: "/super/organization", label: "Gedung, Divisi & Group", icon: Building2 },
    { href: "/super/admins", label: "Akun & Role Admin", icon: ShieldCheck },
    { href: "/super/settings", label: "Pengaturan Global", icon: Settings },
    { href: "/super/audit-logs", label: "Audit Log", icon: ScrollText },
    { href: "/super/qr-display", label: "Display QR Gedung", icon: QrCode },
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      <aside className="w-full md:w-64 bg-slate-900 text-slate-100 flex flex-col shrink-0">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <div className="font-bold text-sm">Panel Admin Absensi</div>
            <div className="text-xs text-slate-400">
              {user?.name} ({user?.role})
            </div>
          </div>
          <Link
            href="/"
            className="text-xs px-2 py-1 rounded bg-slate-800 text-sky-400 hover:bg-slate-700 flex items-center gap-1"
            title="Mode Karyawan"
          >
            <Clock className="w-3.5 h-3.5" />
            Absen
          </Link>
        </div>

        <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
          <div className="text-[11px] uppercase tracking-wider text-slate-400 px-3 py-1">
            Operasional
          </div>
          {adminNav.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                  active
                    ? "bg-sky-600 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}

          {user?.role === "super_admin" && (
            <>
              <div className="text-[11px] uppercase tracking-wider text-slate-400 px-3 pt-4 pb-1">
                Super Admin
              </div>
              {superNav.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                      active
                        ? "bg-sky-600 text-white"
                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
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

        <div className="p-3 border-t border-slate-800">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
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
