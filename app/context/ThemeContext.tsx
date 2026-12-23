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
import { flushSync } from "react-dom";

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

interface ViewTransitionLike {
  finished: Promise<void>;
  ready: Promise<void>;
  skipTransition: () => void;
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (
    updateCallback: () => void | Promise<void>
  ) => ViewTransitionLike;
};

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

function applyThemeState(shade: ThemeShade) {
  try {
    window.localStorage.setItem(STORAGE_KEY, shade);
  } catch {
    // Ignore storage access errors in restricted environments
  }
  syncDocumentTheme(shade);
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function ThemeProvider({
  children,
  defaultTheme = "dark",
}: ThemeProviderProps) {
  const getSnapshot = useCallback(
    () => readStoredTheme(defaultTheme),
    [defaultTheme]
  );
  const getServerSnapshot = useCallback(() => defaultTheme, [defaultTheme]);

  const theme = useSyncExternalStore(
    subscribeToTheme,
    getSnapshot,
    getServerSnapshot
  );

  const switchTokenRef = useRef(0);
  const activeTransitionRef = useRef<ViewTransitionLike | null>(null);

  useEffect(() => {
    syncDocumentTheme(theme);
  }, [theme]);

  useEffect(() => {
    return () => {
      switchTokenRef.current += 1;
      activeTransitionRef.current?.skipTransition();
      activeTransitionRef.current = null;
      delete document.documentElement.dataset.themeSwitching;
    };
  }, []);

  const setTheme = useCallback((shade: ThemeShade) => {
    const root = document.documentElement;
    const currentShade = root.dataset.theme;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const startViewTransition = (
      document as DocumentWithViewTransition
    ).startViewTransition?.bind(document);

    // Advance token and skip any in-flight transition so older completions
    // can never end or strip `data-theme-switching` from a newer switch.
    const token = switchTokenRef.current + 1;
    switchTokenRef.current = token;
    if (activeTransitionRef.current) {
      activeTransitionRef.current.skipTransition();
      activeTransitionRef.current = null;
    }

    if (currentShade === shade || reducedMotion || !startViewTransition) {
      delete root.dataset.themeSwitching;
      applyThemeState(shade);
      return;
    }

    root.dataset.themeSwitching = "true";

    let transition: ViewTransitionLike;
    try {
      transition = startViewTransition(async () => {
        flushSync(() => {
          applyThemeState(shade);
        });
        // Yield one microtask so MutationObservers (hover-field, MeshSimulation)
        // snap canvas/SVG colors before the new snapshot is captured.
        await Promise.resolve();
      });
    } catch {
      if (switchTokenRef.current === token) {
        delete root.dataset.themeSwitching;
      }
      applyThemeState(shade);
      return;
    }

    activeTransitionRef.current = transition;

    transition.ready.catch(() => {
      // Ignore AbortError caused by skipTransition() on rapid repeated clicks.
    });

    transition.finished
      .catch(() => {
        // Ignore AbortError caused by skipTransition() on rapid repeated clicks.
      })
      .finally(() => {
        if (switchTokenRef.current === token) {
          activeTransitionRef.current = null;
          delete root.dataset.themeSwitching;
        }
      });
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, setTheme }),
    [theme, setTheme]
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
