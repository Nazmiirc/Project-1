"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export default function ThemeToggle() {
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
    <div className="fixed bottom-24 right-4 z-50 flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 p-1.5 shadow-lg shadow-slate-900/10 backdrop-blur dark:border-white/10 dark:bg-[#151122]/90 md:bottom-4">
      <Sun className={`h-4 w-4 ${isDark ? "text-slate-400" : "text-purple-600"}`} />
      <span
        className={`text-xs font-semibold ${
          isDark ? "text-slate-400" : "text-purple-700"
        }`}
      >
        Terang
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={isDark}
        aria-label="Ganti mode gelap atau terang"
        onClick={toggleTheme}
        className="relative h-6 w-11 rounded-full bg-slate-300 transition-colors dark:bg-purple-600"
      >
        <span
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
            isDark ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
      <Moon className={`h-4 w-4 ${isDark ? "text-purple-300" : "text-slate-400"}`} />
      <span
        className={`text-xs font-semibold ${
          isDark ? "text-purple-200" : "text-slate-500"
        }`}
      >
        Gelap
      </span>
    </div>
  );
}