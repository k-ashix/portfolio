import React, { memo, useRef, useState } from "react";
import {
  CINEMATIC_HEADER_TRANSITION_STYLE,
  FROSTED_GLASS_PILL_STYLE,
  useScrollHeaderVisibility,
} from "./BackButton";
import { useTheme, type ThemeMode } from "./Theme";

export const DEFAULT_GLOBAL_SEARCH_PLACEHOLDER = "Search";

export interface GlobalSearchBarProps {
  /** Controlled search query string (optional; supports uncontrolled usage via `defaultValue`) */
  value?: string;
  /** Initial search query when uncontrolled (default: '') */
  defaultValue?: string;
  /** Callback fired whenever the search query changes */
  onChange?: (nextValue: string) => void;
  /** Optional callback fired when the user clears the search input (e.g. via Escape key) */
  onClear?: () => void;
  /** Active theme mode ('light' | 'dark'); automatically reads from ThemeProvider if omitted */
  theme?: ThemeMode;
  /** Placeholder text shown centered when the input is empty (default: 'Search') */
  placeholder?: string;
  /** Controlled visibility state (optional; defaults to scroll-driven when `autoHideOnScroll` is enabled) */
  visible?: boolean;
  /** Automatically hide while scrolling and show again when scrolling stops (default: true when standalone, false when controlled) */
  autoHideOnScroll?: boolean;
  /** Delay in ms after scrolling stops before showing the search bar again (default: 380ms) */
  scrollIdleDelayMs?: number;
  /** Optional custom max-width (number in px or CSS string) */
  maxWidth?: number | string;
  /** Accessible label for the search input */
  ariaLabel?: string;
  /** Optional data-testid (defaults to 'global-search-bar') */
  testId?: string;
  /** Optional className override for responsive container placement */
  className?: string;
}

/**
 * Pure helper that normalizes a search query string (trims leading/trailing whitespace,
 * collapses consecutive internal whitespace to a single space, and lowercases).
 */
export function normalizeSearchQuery(rawQuery: string): string {
  if (typeof rawQuery !== "string") return "";
  return rawQuery.replace(/\s+/g, " ").trim().toLowerCase();
}

/**
 * Pure helper that checks whether a folder name (or fallback label) matches the given search query.
 * Supports case-insensitive substring matching, normalized whitespace, and Unicode/emoji graphemes.
 */
export function matchesFolderSearchQuery(
  folderName: string,
  fallbackLabel: string,
  rawQuery: string
): boolean {
  const normalizedQuery = normalizeSearchQuery(rawQuery);
  if (!normalizedQuery) return true;

  const effectiveName = (
    folderName && folderName.trim().length > 0 ? folderName : fallbackLabel
  )
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

  const normalizedFallback = (fallbackLabel || "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

  return (
    effectiveName.includes(normalizedQuery) ||
    normalizedFallback.includes(normalizedQuery)
  );
}

/**
 * Pure generic helper to filter an array of folder items by name using `matchesFolderSearchQuery`.
 */
export function filterFoldersByQuery<
  T extends { folderName?: string; label?: string; index?: number },
>(items: readonly T[], rawQuery: string): T[] {
  const normalizedQuery = normalizeSearchQuery(rawQuery);
  if (!normalizedQuery) return [...items];

  return items.filter((item, idx) => {
    const fallbackLabel =
      item.label || `Folder ${item.index !== undefined ? item.index : idx + 1}`;
    return matchesFolderSearchQuery(
      item.folderName || "",
      fallbackLabel,
      normalizedQuery
    );
  });
}

/**
 * Frosted-Glass Global Search Bar (`src/components/GlobalSearchBar.tsx`):
 * - Standalone, reusable component with a clean public API (controlled or uncontrolled,
 *   auto-connected to `ThemeProvider`).
 * - Matches `ThreeDotButton` and `BackButton` in height (`36px` / `h-9`) and frosted-glass
 *   surface styling (`backdrop-filter: blur(22px) saturate(165%)`, `tokens.menuTriggerSurfaceClass`).
 * - Clean, icon-free text input (`px-3.5 text-center placeholder:text-center`) with centered `"Search"`
 *   placeholder text and no search or cross (`X`) icons inside the search bar.
 * - Memoized with `React.memo` so clicking/focusing the search bar or updating sibling controls
 *   never causes unnecessary re-renders.
 */
const GlobalSearchBarComponent: React.FC<GlobalSearchBarProps> = ({
  value: controlledValue,
  defaultValue = "",
  onChange,
  onClear,
  theme: propTheme,
  placeholder = DEFAULT_GLOBAL_SEARCH_PLACEHOLDER,
  visible: controlledVisible,
  autoHideOnScroll,
  scrollIdleDelayMs = 380,
  maxWidth,
  ariaLabel = "Search folders by name",
  testId = "global-search-bar",
  className = "",
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [internalValue, setInternalValue] = useState<string>(defaultValue);
  const { tokens, isDark } = useTheme(propTheme);

  const effectiveAutoHide =
    autoHideOnScroll !== undefined
      ? autoHideOnScroll
      : controlledVisible === undefined;

  const { visible } = useScrollHeaderVisibility({
    autoHideOnScroll: effectiveAutoHide,
    scrollIdleDelayMs,
    visible: controlledVisible,
  });

  const value = controlledValue !== undefined ? controlledValue : internalValue;
  const hasQuery = value.trim().length > 0;

  const updateValue = (nextValue: string) => {
    if (controlledValue === undefined) {
      setInternalValue(nextValue);
    }
    onChange?.(nextValue);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape" && value.length > 0) {
      e.stopPropagation();
      updateValue("");
      onClear?.();
    }
  };

  const applyStandaloneFade =
    effectiveAutoHide && controlledVisible === undefined;

  return (
    <div
      role="search"
      data-testid={testId}
      data-theme={tokens.mode}
      data-visible={visible ? "true" : "false"}
      data-has-query={hasQuery ? "true" : "false"}
      style={{
        ...FROSTED_GLASS_PILL_STYLE,
        ...(applyStandaloneFade ? CINEMATIC_HEADER_TRANSITION_STYLE : {}),
        ...(maxWidth !== undefined ? { maxWidth } : {}),
      }}
      className={`relative flex items-center justify-center h-9 px-3.5 rounded-full transition-colors duration-200 select-none w-full max-w-[200px] sm:max-w-[240px] md:max-w-[280px] ${
        applyStandaloneFade
          ? visible
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 -translate-y-1.5 pointer-events-none"
          : visible
            ? "pointer-events-auto"
            : "pointer-events-none"
      } ${tokens.menuTriggerSurfaceClass} ${className}`}
    >
      <input
        id={testId}
        name={testId}
        ref={inputRef}
        type="search"
        data-testid={`${testId}-input`}
        aria-label={ariaLabel}
        value={value}
        placeholder={placeholder}
        onChange={(e) => updateValue(e.target.value)}
        onKeyDown={handleKeyDown}
        className={`w-full min-w-0 bg-transparent border-none outline-none text-center placeholder:text-center text-[13px] sm:text-[13.5px] font-medium tracking-[-0.01em] leading-none placeholder:font-normal ${
          isDark
            ? "text-stone-100 placeholder:text-stone-400/80"
            : "text-[#2d2b28] placeholder:text-[#78746c]/85"
        } [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden`}
      />
    </div>
  );
};

export const GlobalSearchBar = memo(GlobalSearchBarComponent);
GlobalSearchBar.displayName = "GlobalSearchBar";

export default GlobalSearchBar;
