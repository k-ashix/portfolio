"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";

// --- PUBLIC TYPES ---

export type ThemeShade = "dark" | "light";

export interface ThemeContextValue {
  theme: ThemeShade;
  setTheme: (shade: ThemeShade) => void;
  toggleTheme: () => void;
}

export interface ThemeProviderProps {
  children: ReactNode;
  defaultTheme?: ThemeShade;
}

// --- PUBLIC TYPES (END) ---

const STORAGE_KEY = "portfolio-theme";
const THEME_EVENT = "portfolio-theme-change";

const ThemeContext = createContext<ThemeContextValue | null>(null);

function subscribeToTheme(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(THEME_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(THEME_EVENT, callback);
  };
}

function readStoredTheme(defaultTheme: ThemeShade): ThemeShade {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "dark" || saved === "light") {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
  return defaultTheme;
}

export function ThemeProvider({
  children,
  defaultTheme = "dark",
}: ThemeProviderProps) {
  const theme = useSyncExternalStore(
    subscribeToTheme,
    () => readStoredTheme(defaultTheme),
    () => defaultTheme,
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const setTheme = useCallback((shade: ThemeShade) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, shade);
    } catch {
      // Ignore storage access errors in restricted environments
    }
    document.documentElement.dataset.theme = shade;
    window.dispatchEvent(new Event(THEME_EVENT));
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
