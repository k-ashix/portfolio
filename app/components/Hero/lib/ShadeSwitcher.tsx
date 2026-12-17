"use client";

import { useTheme } from "@/app/context";
import type { ThemeShade } from "@/app/context";

const SHADES: ReadonlyArray<{ id: ThemeShade; label: string }> = [
  { id: "dark", label: "The Dark" },
  { id: "light", label: "The Light" },
];

interface ShadeSwitcherProps {
  labelledBy: string;
}

export function ShadeSwitcher({ labelledBy }: ShadeSwitcherProps) {
  const { theme, setTheme } = useTheme();

  const handleSelectShade = (shade: ThemeShade) => {
    if (shade === theme) return;
    setTheme(shade);
  };

  return (
    <div
      className="flex flex-wrap items-center justify-center gap-4 sm:gap-6"
      role="group"
      aria-labelledby={labelledBy}
    >
      {SHADES.map(({ id, label }) => {
        const isActive = theme === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => handleSelectShade(id)}
            aria-pressed={isActive}
            className={`hero-shade-btn min-h-[2.25rem] cursor-pointer select-none rounded-full px-5 py-2 text-xs font-semibold tracking-[0.02em] sm:text-sm ${
              isActive ? "hero-shade-btn-active" : ""
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
