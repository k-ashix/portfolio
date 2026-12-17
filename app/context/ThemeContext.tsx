"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";

// --- PUBLIC TYPES ---

export type ThemeShade = "dark" | "light";

export interface ThemeContextValue {
  theme: ThemeShade;
  setTheme: (shade: ThemeShade) => void;
}

export interface ThemeProviderProps {
  children: ReactNode;
  defaultTheme?: ThemeShade;
}

// --- PUBLIC TYPES (END) ---

const STORAGE_KEY = "portfolio-theme";
const THEME_EVENT = "portfolio-theme-change";
const THEME_SWITCH_DURATION_MS = 850;

const ThemeContext = createContext<ThemeContextValue | null>(null);

function syncDocumentTheme(shade: ThemeShade) {
  if (document.documentElement.dataset.theme !== shade) {
    document.documentElement.dataset.theme = shade;
  }
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta && meta.getAttribute("content") !== shade) {
    meta.setAttribute("content", shade);
  }
}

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
  const getSnapshot = useCallback(
    () => readStoredTheme(defaultTheme),
    [defaultTheme],
  );
  const getServerSnapshot = useCallback(() => defaultTheme, [defaultTheme]);

  const theme = useSyncExternalStore(
    subscribeToTheme,
    getSnapshot,
    getServerSnapshot,
  );

  const switchTimerRef = useRef<number | null>(null);

  useEffect(() => {
    syncDocumentTheme(theme);
  }, [theme]);

  useEffect(() => {
    return () => {
      if (switchTimerRef.current !== null) {
        window.clearTimeout(switchTimerRef.current);
        switchTimerRef.current = null;
      }
      delete document.documentElement.dataset.themeSwitching;
    };
  }, []);

  const setTheme = useCallback((shade: ThemeShade) => {
    const currentShade = document.documentElement.dataset.theme;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (switchTimerRef.current !== null) {
      window.clearTimeout(switchTimerRef.current);
      switchTimerRef.current = null;
    }

    if (currentShade !== shade && !reducedMotion) {
      document.documentElement.dataset.themeSwitching = "true";
      switchTimerRef.current = window.setTimeout(() => {
        delete document.documentElement.dataset.themeSwitching;
        switchTimerRef.current = null;
      }, THEME_SWITCH_DURATION_MS);
    } else {
      delete document.documentElement.dataset.themeSwitching;
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, shade);
    } catch {
      // Ignore storage access errors in restricted environments
    }
    syncDocumentTheme(shade);
    window.dispatchEvent(new Event(THEME_EVENT));
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, setTheme }),
    [theme, setTheme],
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
