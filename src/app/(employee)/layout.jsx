"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Clock, History, KeyRound, LogOut, Shield } from "lucide-react";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";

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
    { href: "/password", label: "Password", icon: KeyRound },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-20 sm:pb-6">
      <header className="bg-slate-900 text-white px-4 py-3 sticky top-0 z-30">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <div>
            <div className="font-bold text-sm tracking-tight">Absensi Perusahaan</div>
            {userName && <div className="text-xs text-slate-300">{userName}</div>}
          </div>
          <div className="flex items-center gap-2">
            {(role === "admin" || role === "super_admin") && (
              <Link
                href="/admin"
                className="px-2.5 py-1 rounded-md bg-sky-500/20 text-sky-300 text-xs font-medium flex items-center gap-1 hover:bg-sky-500/30"
              >
                <Shield className="w-3.5 h-3.5" />
                Admin
              </Link>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-slate-800"
              title="Keluar"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-5">{children}</main>

      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 z-30 sm:static sm:max-w-lg sm:mx-auto sm:rounded-xl sm:border sm:mt-4">
        <div className="grid grid-cols-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center py-2.5 text-xs font-medium ${
                  active ? "text-slate-900" : "text-slate-400 hover:text-slate-600"
                }`}
              >
                <Icon className={`w-5 h-5 mb-0.5 ${active ? "text-sky-600" : ""}`} />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
