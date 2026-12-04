"use client";

import { Moon, Sun } from "lucide-react";

const THEME_KEY = "maxtube.theme";

export function ThemeToggle() {
  const toggle = () => {
    const el = document.documentElement;
    const isLight = el.classList.toggle("light");
    try {
      localStorage.setItem(THEME_KEY, isLight ? "light" : "dark");
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      title="Basculer entre thème sombre et clair"
      aria-label="Basculer le thème"
      className="inline-flex items-center gap-2 px-3.5 h-10 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
    >
      <Sun className="w-4 h-4 theme-icon-dark" />
      <Moon className="w-4 h-4 theme-icon-light" />
      <span className="text-xs font-semibold tracking-wide">Thème</span>
    </button>
  );
}
