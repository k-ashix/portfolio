import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Moon, Sun } from "lucide-react";

export type ThemeMode = "light" | "dark";
export type SketchThemeMode = ThemeMode;

export interface ProgressiveBlurGlassTokens {
  enableSubtleNoise: boolean;
  subtleNoiseOpacity: number;
}

export interface ThemeTokens {
  mode: ThemeMode;
  isDark: boolean;
  /** Viewport outer background class */
  viewportBgClass: string;
  /** Three.js scene background color hex */
  sceneBackgroundHex: string;
  /** Radial gradient color stops [center, mid, edge] for the archival paper backdrop */
  paperGradientStops: [string, string, string];
  /** 3-dot circular button surface classes */
  menuTriggerSurfaceClass: string;
  /** 3-dot circular button dot color class */
  menuDotColorClass: string;
  /** Dropdown popup card surface classes */
  menuCardSurfaceClass: string;
  /** Dropdown row label text color class */
  menuLabelTextClass: string;
  /** OnOffToggle active track class */
  toggleTrackOnClass: string;
  /** OnOffToggle inactive track class */
  toggleTrackOffClass: string;
  /** OnOffToggle inactive label text class */
  toggleLabelOffClass: string;
  /** Theme toggle button surface classes */
  themeToggleSurfaceClass: string;
  /** Notification banner classes */
  notificationBannerClass: string;
  /** ProgressiveBlur monochromatic SVG dither noise configuration */
  progressiveBlurGlass: ProgressiveBlurGlassTokens;
}

export const LIGHT_THEME_TOKENS: ThemeTokens = {
  mode: "light",
  isDark: false,
  viewportBgClass: "bg-[#f7f7f5]",
  sceneBackgroundHex: "#fbfbfa",
  paperGradientStops: ["#fbfbfa", "#fbfbfa", "#fbfbfa"],
  menuTriggerSurfaceClass:
    "bg-[#f3f0e8]/82 text-[#3c3a36] shadow-none border border-black/[0.065] hover:bg-[#eae6dc]/90",
  menuDotColorClass: "bg-[#3c3a36]",
  menuCardSurfaceClass:
    "bg-[#f3f0e8]/86 text-[#3c3a36] shadow-none border border-black/[0.065]",
  menuLabelTextClass: "text-[#3c3a36]",
  toggleTrackOnClass: "bg-[#3c3a36]",
  toggleTrackOffClass: "bg-black/[0.075]",
  toggleLabelOffClass: "right-2.5 text-[#6e6b64]",
  themeToggleSurfaceClass:
    "bg-black/[0.065] text-[#3c3a36] hover:bg-black/[0.11]",
  notificationBannerClass:
    "bg-[#f4efe4] text-[#5c4028] border border-amber-900/15 shadow-none",
  progressiveBlurGlass: {
    enableSubtleNoise: true,
    subtleNoiseOpacity: 0.035,
  },
};

export const DARK_THEME_TOKENS: ThemeTokens = {
  mode: "dark",
  isDark: true,
  viewportBgClass: "bg-[#171615]",
  sceneBackgroundHex: "#171615",
  paperGradientStops: ["#171615", "#171615", "#171615"],
  menuTriggerSurfaceClass:
    "bg-[#252422]/82 text-stone-100 shadow-none border border-white/10 hover:bg-[#2f2e2b]/90",
  menuDotColorClass: "bg-stone-200",
  menuCardSurfaceClass:
    "bg-[#242321]/86 text-stone-100 shadow-none border border-white/[0.08]",
  menuLabelTextClass: "text-stone-100",
  toggleTrackOnClass: "bg-emerald-500/85",
  toggleTrackOffClass: "bg-white/12",
  toggleLabelOffClass: "right-2.5 text-stone-300",
  themeToggleSurfaceClass: "bg-white/12 text-amber-200 hover:bg-white/18",
  notificationBannerClass:
    "bg-[#28241e] text-amber-200 border border-amber-500/30 shadow-none",
  progressiveBlurGlass: {
    enableSubtleNoise: true,
    subtleNoiseOpacity: 0.035,
  },
};

/**
 * Pure helper returning the complete Light or Dark mode design tokens.
 */
export function getThemeTokens(theme: ThemeMode = "light"): ThemeTokens {
  return theme === "dark" ? DARK_THEME_TOKENS : LIGHT_THEME_TOKENS;
}

/**
 * Pure helper computing the toggled next theme mode ('light' <-> 'dark').
 */
export function resolveNextTheme(currentTheme: ThemeMode): ThemeMode {
  return currentTheme === "dark" ? "light" : "dark";
}

export interface ThemeContextValue {
  theme: ThemeMode;
  isDark: boolean;
  tokens: ThemeTokens;
  setTheme: (nextTheme: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export interface ThemeProviderProps {
  /** Initial theme when uncontrolled (default: 'light') */
  defaultTheme?: ThemeMode;
  /** Controlled theme mode (optional) */
  theme?: ThemeMode;
  /** Controlled theme change callback (optional) */
  onThemeChange?: (nextTheme: ThemeMode) => void;
  children: React.ReactNode;
}

/**
 * Standalone Light & Dark Theme System Provider.
 * Synchronizes document root `data-theme` attribute and provides theme tokens and actions
 * anywhere in the application.
 */
export const ThemeProvider: React.FC<ThemeProviderProps> = ({
  defaultTheme = "light",
  theme: controlledTheme,
  onThemeChange,
  children,
}) => {
  const [internalTheme, setInternalTheme] = useState<ThemeMode>(defaultTheme);
  const activeTheme =
    controlledTheme !== undefined ? controlledTheme : internalTheme;

  const setTheme = useCallback(
    (nextTheme: ThemeMode) => {
      if (controlledTheme === undefined) {
        setInternalTheme(nextTheme);
      }
      onThemeChange?.(nextTheme);
    },
    [controlledTheme, onThemeChange]
  );

  const toggleTheme = useCallback(() => {
    setTheme(resolveNextTheme(activeTheme));
  }, [activeTheme, setTheme]);

  useEffect(() => {
    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.setAttribute("data-theme", activeTheme);
      document.documentElement.classList.toggle("dark", activeTheme === "dark");
    }
  }, [activeTheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: activeTheme,
      isDark: activeTheme === "dark",
      tokens: getThemeTokens(activeTheme),
      setTheme,
      toggleTheme,
    }),
    [activeTheme, setTheme, toggleTheme]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};

/**
 * Hook to access or control the application theme system.
 * Works both inside `<ThemeProvider>` and standalone with optional controlled props.
 */
export function useTheme(
  controlledTheme?: ThemeMode,
  onControlledThemeChange?: (nextTheme: ThemeMode) => void
): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  const [fallbackTheme, setFallbackTheme] = useState<ThemeMode>(
    controlledTheme ?? "light"
  );

  const effectiveTheme = controlledTheme ?? ctx?.theme ?? fallbackTheme;

  const setTheme = useCallback(
    (nextTheme: ThemeMode) => {
      if (onControlledThemeChange) {
        onControlledThemeChange(nextTheme);
      } else if (ctx) {
        ctx.setTheme(nextTheme);
      } else {
        setFallbackTheme(nextTheme);
      }
    },
    [onControlledThemeChange, ctx]
  );

  const toggleTheme = useCallback(() => {
    setTheme(resolveNextTheme(effectiveTheme));
  }, [effectiveTheme, setTheme]);

  return useMemo(
    () => ({
      theme: effectiveTheme,
      isDark: effectiveTheme === "dark",
      tokens: getThemeTokens(effectiveTheme),
      setTheme,
      toggleTheme,
    }),
    [effectiveTheme, setTheme, toggleTheme]
  );
}

export interface ThemeToggleProps {
  /** Current theme mode (optional if wrapped in ThemeProvider) */
  theme?: ThemeMode;
  /** Callback invoked when the user clicks to toggle Light/Dark mode */
  onThemeChange?: (nextTheme: ThemeMode) => void;
  /** Optional accessible label */
  ariaLabel?: string;
  /** Optional data-testid (defaults to 'menu-theme-toggle') */
  testId?: string;
  /** Optional className override */
  className?: string;
}

/**
 * Standalone, reusable Theme Toggle button component.
 * Handles the interactive click action to toggle between Light and Dark theme modes.
 */
export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  theme: propTheme,
  onThemeChange,
  ariaLabel,
  testId = "menu-theme-toggle",
  className = "",
}) => {
  const { isDark, tokens, toggleTheme } = useTheme(propTheme, onThemeChange);

  return (
    <button
      type="button"
      data-testid={testId}
      data-theme-mode={tokens.mode}
      aria-label={
        ariaLabel ?? (isDark ? "Switch to light theme" : "Switch to dark theme")
      }
      onClick={toggleTheme}
      className={`inline-flex items-center justify-center gap-1.5 h-8 w-[78px] shrink-0 px-3 rounded-full text-[12px] font-medium tracking-tight transition-colors duration-200 select-none cursor-pointer border-none outline-none ${tokens.themeToggleSurfaceClass} ${className}`}
    >
      {isDark ? (
        <>
          <Moon className="w-3.5 h-3.5 shrink-0 text-amber-300" />
          <span>Dark</span>
        </>
      ) : (
        <>
          <Sun className="w-3.5 h-3.5 shrink-0 text-amber-600" />
          <span>Light</span>
        </>
      )}
    </button>
  );
};

export const Theme = ThemeToggle;
export default ThemeToggle;
