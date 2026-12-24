"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Clock, History, LogOut, Shield, User } from "lucide-react";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import ThemeButton from "@/components/ui/ThemeButton";

export default function EmployeeLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [role, setRole] = useState("employee");
  const [userName, setUserName] = useState("");

  useEffect(() => {
    fetch("/api/attendances/active")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) {
          setRole(d.user.role);
          setUserName(d.user.name);
        }
      })
      .catch(() => {});
  }, []);

  async function handleLogout() {
    await authClient.signOut();
    router.push("/login");
    router.refresh();
  }

  const navItems = [
    { href: "/", label: "Absensi", icon: Clock },
    { href: "/history", label: "Riwayat", icon: History },
    { href: "/profile", label: "Profil", icon: User },
  ];

  return (
    <div className="min-h-screen bg-transparent pb-20 sm:pb-6">
      <header className="glass-bar border-b border-purple-900/10 px-4 py-3 sticky top-0 z-30">
        <div className="max-w-lg mx-auto flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-900/20">
              <Clock className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold tracking-tight">Absensi Perusahaan</div>
              {userName && (
                <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {userName}
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {(role === "admin" || role === "super_admin") && (
              <Link
                href="/admin"
                className="px-2.5 py-1 rounded-md bg-purple-50 text-purple-800 text-xs font-medium flex items-center gap-1 hover:bg-purple-100"
              >
                <Shield className="w-3.5 h-3.5" />
                Admin
              </Link>
            )}
            <ThemeButton iconOnly />
            <button
              type="button"
              onClick={handleLogout}
              className="px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-600 flex items-center gap-1 hover:bg-slate-100"
              title="Keluar"
            >
              <LogOut className="w-4 h-4" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main key={pathname} className="max-w-lg mx-auto animate-slide-up px-4 py-5">
        {children}
      </main>

      <nav className="fixed bottom-0 inset-x-0 glass-bar border-t border-slate-200 z-30 sm:static sm:max-w-lg sm:mx-auto sm:rounded-xl sm:border sm:mt-4">
        <div className="grid grid-cols-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`m-1.5 rounded-xl flex flex-col items-center py-2 text-xs font-medium transition ${
                  active
                    ? "bg-purple-100 text-purple-800 shadow-sm dark:bg-purple-500/20 dark:text-purple-200"
                    : "text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-white/5"
                }`}
              >
                <Icon className={`w-5 h-5 mb-0.5 `} />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
