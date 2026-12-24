"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export default function ThemeButton({
  collapsed = false,
  iconOnly = false,
  className = "",
}) {
  const [theme, setTheme] = useState(null);

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);

  function toggleTheme() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";

    root.dataset.theme = next;
    root.style.colorScheme = next;

    try {
      localStorage.setItem("theme", next);
    } catch {
      // Ignore storage errors (private mode, blocked storage).
    }

    root.classList.add("theme-transition");
    window.setTimeout(() => root.classList.remove("theme-transition"), 400);
    setTheme(next);
  }

  if (!theme) return null;

  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Ganti mode ${isDark ? "terang" : "gelap"}`}
      title={`Ganti mode ${isDark ? "terang" : "gelap"}`}
      className={`inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white/80 text-slate-700 shadow-sm transition hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 ${
        iconOnly ? "h-8 w-8 px-0" : collapsed ? "md:w-8 md:px-0" : "w-full px-3 py-2"
      } ${className}`}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      {!iconOnly && (
        <span className={`text-sm ${collapsed ? "md:hidden" : ""}`}>
          {isDark ? "Mode Terang" : "Mode Gelap"}
        </span>
      )}
    </button>
  );
}