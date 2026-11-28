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
}

export interface ThemeProviderProps {
  children: ReactNode;
  defaultTheme?: ThemeShade;
}

export interface ThemeScriptProps {
  defaultTheme?: ThemeShade;
}

// --- PUBLIC TYPES (END) ---

const STORAGE_KEY = "portfolio-theme";
const THEME_EVENT = "portfolio-theme-change";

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

export function ThemeScript({ defaultTheme = "dark" }: ThemeScriptProps) {
  const script = `(function(){try{var s=localStorage.getItem("${STORAGE_KEY}");var t=s==="dark"||s==="light"?s:"${defaultTheme}";document.documentElement.dataset.theme=t;var m=document.querySelector('meta[name="color-scheme"]');if(m)m.setAttribute("content",t);}catch(e){}})();`;

  return <script dangerouslySetInnerHTML={{ __html: script }} />;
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

  useEffect(() => {
    syncDocumentTheme(theme);
  }, [theme]);

  const setTheme = useCallback((shade: ThemeShade) => {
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
