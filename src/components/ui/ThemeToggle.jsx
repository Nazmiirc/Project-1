"use client";

import { Moon, Sun } from "lucide-react";

export default function ThemeToggle() {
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
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Ganti mode gelap atau terang"
      title="Ganti mode gelap atau terang"
      className="fixed bottom-24 right-4 z-50 flex h-11 w-11 items-center justify-center rounded-2xl border border-purple-900/10 bg-white/85 text-purple-700 shadow-lg shadow-purple-900/15 backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 hover:bg-white hover:shadow-xl dark:border-purple-400/20 dark:bg-purple-500/15 dark:text-purple-200 dark:hover:bg-purple-500/25 sm:right-4 sm:bottom-4"
    >
      <Moon className="theme-icon theme-icon-moon h-5 w-5" aria-hidden="true" />
      <Sun className="theme-icon theme-icon-sun h-5 w-5" aria-hidden="true" />
    </button>
  );
}