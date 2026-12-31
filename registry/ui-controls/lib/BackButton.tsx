import React, { memo, useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronLeft } from "lucide-react";
import { useTheme, type ThemeMode } from "./Theme";

/**
 * Shared frosted-glass CSS style (`backdrop-filter: blur(22px) saturate(165%)`)
 * matching the ThreeDotButton, GlobalSearchBar, and Folder glass aesthetic.
 */
export const FROSTED_GLASS_PILL_STYLE: React.CSSProperties = {
  backdropFilter: "blur(22px) saturate(165%)",
  WebkitBackdropFilter: "blur(22px) saturate(165%)",
  boxShadow: "none",
};

/**
 * Smooth, cinematic cubic-bezier transition for dismissing and revealing
 * the header controls on scroll without aggressive or flashy jumps.
 */
export const CINEMATIC_HEADER_TRANSITION_STYLE: React.CSSProperties = {
  transitionProperty: "opacity, transform",
  transitionDuration: "460ms",
  transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
  willChange: "opacity, transform",
};

export const TABLET_MAX_VIEWPORT_WIDTH_PX = 1179;

export interface ScrollHeaderVisibilityInput {
  /** Whether the user is actively scrolling */
  isScrolling: boolean;
  /** Explicit controlled visibility prop (optional) */
  controlledVisible?: boolean;
  /** Whether auto-hide on scroll is enabled */
  autoHideOnScroll?: boolean;
  /** Whether an interactive child (e.g. search input or dropdown menu) is currently focused/open */
  isPinnedOpen?: boolean;
  /** Optional device tier ('mobile' | 'tablet' | 'desktop'); desktop (> tablet) never hides on scroll */
  deviceTier?: "mobile" | "tablet" | "desktop";
  /** Optional viewport width in px; screens > tablet (>= 1180px) never hide on scroll */
  viewportWidth?: number;
  /** Whether the page actually needs to scroll (default: true) */
  canScroll?: boolean;
}

/**
 * Pure helper that resolves whether a header control (`BackButton`, `GlobalSearchBar`, `ThreeDotMenu`)
 * should be visible based on scroll activity, device tier, scrollability, controlled visibility, and pinned state.
 * - Never hides on larger screens (`> tablet`, i.e., `deviceTier === 'desktop'` or `viewportWidth >= 1180`).
 * - Never hides when the page does not need to scroll (`canScroll === false`).
 */
export function resolveScrollHeaderVisibility(
  input: ScrollHeaderVisibilityInput
): boolean {
  const {
    isScrolling,
    controlledVisible,
    autoHideOnScroll = true,
    isPinnedOpen = false,
    deviceTier,
    viewportWidth,
    canScroll = true,
  } = input;

  if (controlledVisible !== undefined) {
    return controlledVisible;
  }
  if (isPinnedOpen) {
    return true;
  }
  if (
    deviceTier === "desktop" ||
    (viewportWidth !== undefined &&
      viewportWidth > TABLET_MAX_VIEWPORT_WIDTH_PX)
  ) {
    return true;
  }
  if (!canScroll) {
    return true;
  }
  if (autoHideOnScroll && isScrolling) {
    return false;
  }
  return true;
}

export interface UseScrollHeaderVisibilityOptions {
  /** Whether to automatically hide while scrolling and show again when scrolling stops (default: true) */
  autoHideOnScroll?: boolean;
  /** Delay in ms after the last scroll event before smoothly revealing the controls again (default: 380ms) */
  scrollIdleDelayMs?: number;
  /** Minimum accumulated scroll delta in px to trigger hiding so micro-jitter never flashes (default: 6px) */
  minScrollDeltaPx?: number;
  /** Optional controlled visibility override */
  visible?: boolean;
  /** Optional flag keeping the header visible (e.g. when dropdown or search input is active) */
  isPinnedOpen?: boolean;
  /** Optional device tier ('mobile' | 'tablet' | 'desktop') */
  deviceTier?: "mobile" | "tablet" | "desktop";
}

/**
 * Reusable React hook that hides header controls (`BackButton`, `GlobalSearchBar`, `ThreeDotMenu`)
 * on mobile and tablet viewports while scrolling and smoothly restores them once scrolling stops.
 * - Never triggers per-frame re-renders (state updates at most once when scrolling begins and once when idle).
 * - Never hides on larger desktop screens (`> tablet`, `>= 1180px`) or when the page does not need to scroll.
 */
export function useScrollHeaderVisibility(
  options: UseScrollHeaderVisibilityOptions = {}
): { visible: boolean; isScrolling: boolean } {
  const {
    autoHideOnScroll = true,
    scrollIdleDelayMs = 380,
    minScrollDeltaPx = 6,
    visible: controlledVisible,
    isPinnedOpen = false,
    deviceTier,
  } = options;

  const [isScrolling, setIsScrolling] = useState<boolean>(false);
  const idleTimerRef = useRef<number | null>(null);
  const accumulatedDeltaRef = useRef<number>(0);
  const lastScrollTopRef = useRef<number>(
    typeof window !== "undefined"
      ? window.scrollY || document.documentElement.scrollTop || 0
      : 0
  );

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !autoHideOnScroll ||
      controlledVisible !== undefined ||
      deviceTier === "desktop"
    ) {
      setIsScrolling((prev) => (prev ? false : prev));
      return;
    }

    const clearIdleTimer = () => {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
    };

    const handleScroll = () => {
      // Never hide on larger screens (> tablet)
      if (window.innerWidth > TABLET_MAX_VIEWPORT_WIDTH_PX) {
        accumulatedDeltaRef.current = 0;
        setIsScrolling((prev) => (prev ? false : prev));
        return;
      }

      // Never hide if the viewport does not actually need to scroll
      const docHeight = Math.max(
        document.documentElement.scrollHeight,
        document.body.scrollHeight
      );
      const maxScrollTop = docHeight - window.innerHeight;
      if (maxScrollTop <= 8) {
        accumulatedDeltaRef.current = 0;
        setIsScrolling((prev) => (prev ? false : prev));
        return;
      }

      const currentScrollTop =
        window.scrollY || document.documentElement.scrollTop || 0;
      const delta = Math.abs(currentScrollTop - lastScrollTopRef.current);
      lastScrollTopRef.current = currentScrollTop;

      if (delta <= 0.5) return;

      accumulatedDeltaRef.current += delta;
      if (accumulatedDeltaRef.current >= minScrollDeltaPx) {
        setIsScrolling((prev) => (prev ? prev : true));
        clearIdleTimer();
        idleTimerRef.current = window.setTimeout(() => {
          accumulatedDeltaRef.current = 0;
          setIsScrolling((prev) => (prev ? false : prev));
        }, scrollIdleDelayMs);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      clearIdleTimer();
      window.removeEventListener("scroll", handleScroll);
    };
  }, [
    autoHideOnScroll,
    controlledVisible,
    deviceTier,
    scrollIdleDelayMs,
    minScrollDeltaPx,
  ]);

  const viewportWidth =
    typeof window !== "undefined" ? window.innerWidth : undefined;
  const canScroll =
    typeof window !== "undefined" && typeof document !== "undefined"
      ? Math.max(
          document.documentElement.scrollHeight,
          document.body.scrollHeight
        ) -
          window.innerHeight >
        8
      : true;

  const visible = resolveScrollHeaderVisibility({
    isScrolling,
    controlledVisible,
    autoHideOnScroll,
    isPinnedOpen,
    deviceTier,
    viewportWidth,
    canScroll,
  });

  return { visible, isScrolling };
}

export interface BackButtonProps {
  /** Click handler invoked when the user taps/clicks the back button */
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  /** Controlled visibility state (optional; defaults to true or scroll-driven when `autoHideOnScroll` is enabled) */
  visible?: boolean;
  /** Automatically hide while scrolling and reappear when scrolling stops (default: false when controlled by header, true when standalone) */
  autoHideOnScroll?: boolean;
  /** Idle delay in ms after scrolling stops before reappearing (default: 380ms) */
  scrollIdleDelayMs?: number;
  /** Whether the button is disabled */
  disabled?: boolean;
  /** Theme mode ('light' | 'dark'); automatically reads from ThemeProvider if omitted */
  theme?: ThemeMode;
  /** Icon variant ('arrow' | 'chevron') or custom ReactNode (default: 'arrow') */
  icon?: "arrow" | "chevron" | React.ReactNode;
  /** Accessible aria-label (default: 'Go back') */
  ariaLabel?: string;
  /** Optional tooltip title (default: 'Back') */
  title?: string;
  /** Optional data-testid (default: 'liquid-glass-back-button') */
  testId?: string;
  /** Optional className override for positioning */
  className?: string;
}

/**
 * Standalone, reusable Frosted-Glass Circular Back Button (`src/components/BackButton.tsx`):
 * - Matches `ThreeDotButton` in exact visual dimensions (`36px × 36px` / `w-9 h-9 rounded-full`),
 *   expanded transparent hit target (`52px × 52px` via `-inset-2`), theme tokens, and frosted-glass blur.
 * - Memoized with `React.memo` so parent or sibling updates never cause unnecessary re-renders.
 */
const BackButtonComponent: React.FC<BackButtonProps> = ({
  onClick,
  visible: controlledVisible,
  autoHideOnScroll = false,
  scrollIdleDelayMs = 380,
  disabled = false,
  theme: propTheme,
  icon = "arrow",
  ariaLabel = "Go back",
  title = "Back",
  testId = "liquid-glass-back-button",
  className = "",
}) => {
  const { tokens } = useTheme(propTheme);
  const { visible } = useScrollHeaderVisibility({
    autoHideOnScroll,
    scrollIdleDelayMs,
    visible: controlledVisible,
  });

  const renderIcon = () => {
    if (icon === "chevron") {
      return (
        <ChevronLeft aria-hidden="true" className="w-4 h-4 stroke-[2.2]" />
      );
    }
    if (icon === "arrow" || icon === undefined) {
      return <ArrowLeft aria-hidden="true" className="w-4 h-4 stroke-[2.1]" />;
    }
    return icon;
  };

  // When autoHideOnScroll is disabled and controlledVisible is passed by a parent header,
  // let the parent header own the smooth cinematic opacity/transform transition so it isn't compounded twice.
  const applyStandaloneFade = autoHideOnScroll;

  return (
    <button
      type="button"
      data-testid={testId}
      data-visible={visible ? "true" : "false"}
      data-theme={tokens.mode}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onClick}
      title={title}
      className={`relative z-10 flex items-center justify-center w-9 h-9 shrink-0 rounded-full p-0 bg-transparent border-none outline-none shadow-none select-none transition-transform duration-200 active:scale-95 ${
        disabled
          ? "opacity-45 cursor-not-allowed"
          : visible
            ? "cursor-pointer pointer-events-auto"
            : "pointer-events-none"
      } ${className}`}
    >
      {/* 100% Transparent, unblurred, colorless expanded hit area covering 52x52px evenly (identical to ThreeDotButton) */}
      <span
        data-testid={`${testId}-hit-area`}
        aria-hidden="true"
        className="absolute -inset-2 z-0 rounded-full bg-transparent border-none shadow-none"
      />

      {/* Actual 36x36px Frosted-Glass visual circle matching ThreeDotButton */}
      <span
        data-testid={`${testId}-visual`}
        style={{
          ...FROSTED_GLASS_PILL_STYLE,
          ...(applyStandaloneFade ? CINEMATIC_HEADER_TRANSITION_STYLE : {}),
        }}
        className={`relative z-10 flex items-center justify-center w-9 h-9 rounded-full overflow-hidden transition-colors duration-200 ${
          applyStandaloneFade
            ? visible
              ? "opacity-100 translate-y-0"
              : "opacity-0 -translate-y-1.5"
            : ""
        } ${tokens.menuTriggerSurfaceClass}`}
      >
        {renderIcon()}
      </span>
    </button>
  );
};

export const BackButton = memo(BackButtonComponent);
BackButton.displayName = "BackButton";

export default BackButton;
