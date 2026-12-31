import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle } from "lucide-react";
import {
  CINEMATIC_HEADER_TRANSITION_STYLE,
  FROSTED_GLASS_PILL_STYLE,
  useScrollHeaderVisibility,
} from "./BackButton";
import { DirectionalMotionBlur } from "./DirectionalMotionBlur";
import { OnOffToggle } from "./OnOffToggle";
import { getThemeTokens, ThemeMode, ThemeToggle } from "./Theme";
import { VoiceSpeedControl } from "./VoiceSpeedControl";

export interface ThreeDotButtonProps {
  /** Whether the dropdown menu is currently open */
  open: boolean;
  /** Whether the button is currently visible (before auto-hide) */
  visible?: boolean;
  /** Whether the button should apply its own standalone opacity/transform fade (default: true) */
  standaloneFade?: boolean;
  /** Click handler to toggle the menu */
  onClick: () => void;
  /** Current theme mode ('light' | 'dark') */
  theme?: ThemeMode;
  /** Accessible label for the trigger button */
  ariaLabel?: string;
  /** Optional title tooltip */
  title?: string;
  /** Optional data-testid (defaults to 'liquid-glass-more-trigger') */
  testId?: string;
}

/**
 * Standalone, reusable 3-Dot Circular Trigger Button (`ThreeDotButton`).
 * - Outer hit area (`52px × 52px` via `-inset-2`) is 100% transparent, colorless, and unblurred.
 * - Inner `36px × 36px` (`w-9 h-9 rounded-full`) visual circle carries the frosted-glass surface tint and 3 dots with zero box-shadow.
 */
const ThreeDotButtonComponent: React.FC<ThreeDotButtonProps> = ({
  open,
  visible = true,
  standaloneFade = true,
  onClick,
  theme = "light",
  ariaLabel = "More options",
  title = "Options",
  testId = "liquid-glass-more-trigger",
}) => {
  const tokens = getThemeTokens(theme);
  const isMenuButtonVisible = visible || open;

  return (
    <button
      type="button"
      data-testid={testId}
      aria-label={ariaLabel}
      aria-expanded={open}
      onClick={onClick}
      className={`relative z-10 flex items-center justify-center w-9 h-9 shrink-0 rounded-full p-0 bg-transparent border-none outline-none shadow-none select-none transition-transform duration-200 active:scale-95 ${
        isMenuButtonVisible
          ? "cursor-pointer pointer-events-auto"
          : "pointer-events-none"
      }`}
      title={title}
    >
      {/* 100% Transparent, unblurred, colorless expanded hit area covering 52x52px evenly */}
      <span
        data-testid="liquid-glass-more-hit-area"
        aria-hidden="true"
        className="absolute -inset-2 z-0 rounded-full bg-transparent border-none shadow-none"
      />

      {/* Actual 36x36px 3-dot visual circle with frosted-glass surface tint and 3 dots */}
      <span
        data-testid="liquid-glass-more-visual"
        style={{
          ...FROSTED_GLASS_PILL_STYLE,
          ...(standaloneFade ? CINEMATIC_HEADER_TRANSITION_STYLE : {}),
        }}
        className={`relative z-10 flex items-center justify-center w-9 h-9 rounded-full overflow-hidden transition-colors duration-200 ${
          standaloneFade
            ? isMenuButtonVisible
              ? "opacity-100 translate-y-0"
              : "opacity-0 -translate-y-1.5"
            : ""
        } ${tokens.menuTriggerSurfaceClass}`}
      >
        <span className="flex items-center justify-center gap-[3.5px]">
          <span
            className={`w-[3.5px] h-[3.5px] rounded-full transition-transform duration-200 ${
              tokens.menuDotColorClass
            } ${open ? "scale-110" : "scale-100"}`}
          />
          <span
            className={`w-[3.5px] h-[3.5px] rounded-full transition-transform duration-200 ${
              tokens.menuDotColorClass
            } ${open ? "scale-110" : "scale-100"}`}
          />
          <span
            className={`w-[3.5px] h-[3.5px] rounded-full transition-transform duration-200 ${
              tokens.menuDotColorClass
            } ${open ? "scale-110" : "scale-100"}`}
          />
        </span>
      </span>
    </button>
  );
};

export const ThreeDotButton = memo(ThreeDotButtonComponent);
ThreeDotButton.displayName = "ThreeDotButton";

export interface ThreeDotMenuItemProps {
  /** Left-side label for the dropdown menu item row */
  label: React.ReactNode;
  /** Right-side interactive control or content (e.g. OnOffToggle, ThemeToggle, VoiceSpeedControl) */
  children: React.ReactNode;
  /** Current theme mode ('light' | 'dark') */
  theme?: ThemeMode;
  /** Optional data-testid for the row */
  testId?: string;
  /** Optional className override */
  className?: string;
}

/**
 * Standalone, reusable Dropdown Item row component (`ThreeDotMenuItem` / `DropdownMenuItem`)
 * for use inside `ThreeDotMenu` or any custom settings dropdown.
 */
const ThreeDotMenuItemComponent: React.FC<ThreeDotMenuItemProps> = ({
  label,
  children,
  theme = "light",
  testId,
  className = "",
}) => {
  const tokens = getThemeTokens(theme);

  return (
    <div
      data-testid={testId}
      className={`flex items-center justify-between gap-4 min-h-[34px] ${className}`}
    >
      <span
        className={`text-[13px] font-medium tracking-[-0.01em] select-none ${tokens.menuLabelTextClass}`}
      >
        {label}
      </span>
      {children}
    </div>
  );
};

export const ThreeDotMenuItem = memo(ThreeDotMenuItemComponent);
ThreeDotMenuItem.displayName = "ThreeDotMenuItem";

export const DropdownMenuItem = ThreeDotMenuItem;

export interface ThreeDotMenuProps {
  /** Whether the Transparent On/Off toggle is checked (optional when using custom `children`) */
  transparentFill?: boolean;
  /** Callback when the user toggles the Transparent On/Off switch */
  onTransparentFillChange?: (nextTransparent: boolean) => void;
  /** Custom label for the primary On/Off toggle row (default: 'Transparent') */
  onOffLabel?: string;
  /** Current theme mode ('light' | 'dark') so the menu surface and controls adapt cleanly */
  theme?: ThemeMode;
  /** Optional callback to toggle Light / Dark theme inside the 3-dot menu */
  onThemeChange?: (nextTheme: ThemeMode) => void;
  /** Current speech speed multiplier (1.0 when inactive, 0.0x when silent, 0.35x-2.2x when speaking) */
  speechSpeedMultiplier?: number;
  /** Optional callback when speech energy changes the speed multiplier */
  onSpeechSpeedMultiplierChange?: (multiplier: number) => void;
  /** Whether voice-driven speed mode is active */
  voiceModeActive?: boolean;
  /** Optional callback when voice-driven speed mode is toggled */
  onVoiceModeActiveChange?: (active: boolean) => void;
  /** Auto-hide timeout in milliseconds when there is no screen interaction (default: 3200ms; pass >= 600000 or 0 to disable inactivity auto-hide) */
  inactivityTimeoutMs?: number;
  /** Optional controlled visibility state (e.g. from shared scroll header visibility) */
  visible?: boolean;
  /** Automatically hide while scrolling and restore when scrolling stops (default: true when standalone, false when controlled) */
  autoHideOnScroll?: boolean;
  /** Idle delay in ms after scrolling stops before showing the button again (default: 380ms) */
  scrollIdleDelayMs?: number;
  /** Optional className override for positioning (defaults to 'fixed top-4 right-4 z-30') */
  className?: string;
  /** Optional custom dropdown item rows (`<ThreeDotMenuItem>`) so `ThreeDotMenu` can be used anywhere */
  children?: React.ReactNode;
}

export type LiquidGlassMoreMenuProps = ThreeDotMenuProps;

/**
 * Standalone, reusable 3-Dot Menu component (`ThreeDotMenu` / `LiquidGlassMoreMenu`):
 * - Decoupled in `src/components` so it can be imported and used anywhere in the codebase.
 * - Automatically hides during active scrolling on mobile/tablet and restores smoothly when scrolling stops.
 * - Memoized with `React.memo` and zero redundant global click/pointer listeners when controlled or when
 *   inactivity timeout is disabled, preventing any re-renders when clicking `BackButton` or `GlobalSearchBar`.
 */
function ThreeDotMenuComponent({
  transparentFill,
  onTransparentFillChange,
  onOffLabel = "Transparent",
  theme = "light",
  onThemeChange,
  speechSpeedMultiplier = 1.0,
  onSpeechSpeedMultiplierChange,
  voiceModeActive,
  onVoiceModeActiveChange,
  inactivityTimeoutMs = 3200,
  visible: controlledVisible,
  autoHideOnScroll,
  scrollIdleDelayMs = 380,
  className = "fixed top-4 right-4 z-30",
  children,
}: ThreeDotMenuProps) {
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(true);
  const [micNotification, setMicNotification] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const isHoveredRef = useRef<boolean>(false);
  const lastMoveScheduleRef = useRef<number>(0);

  const effectiveAutoHideOnScroll =
    autoHideOnScroll !== undefined
      ? autoHideOnScroll
      : controlledVisible === undefined;

  const tokens = getThemeTokens(theme);
  const { isScrolling } = useScrollHeaderVisibility({
    autoHideOnScroll: effectiveAutoHideOnScroll,
    scrollIdleDelayMs,
    visible: controlledVisible,
  });

  // Close open menu if user starts actively scrolling
  useEffect(() => {
    if (isScrolling && open) {
      setOpen(false);
    }
  }, [isScrolling, open]);

  // Synchronized auto-hide after inactivity ONLY when standalone inactivity timeout is active (< 600000ms)
  const shouldEnableInactivityTimer =
    controlledVisible === undefined &&
    inactivityTimeoutMs > 0 &&
    inactivityTimeoutMs < 600000;

  useEffect(() => {
    if (!shouldEnableInactivityTimer) {
      setVisible((prev) => (prev ? prev : true));
      return;
    }

    const clearHideTimer = () => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    };

    const scheduleAutoHide = () => {
      clearHideTimer();
      if (open || isHoveredRef.current) {
        setVisible((prev) => (prev ? prev : true));
        return;
      }
      hideTimerRef.current = window.setTimeout(() => {
        if (!open && !isHoveredRef.current) {
          setVisible((prev) => (prev ? false : prev));
        }
      }, inactivityTimeoutMs);
    };

    const handleImmediateInteraction = () => {
      setVisible((prev) => (prev ? prev : true));
      scheduleAutoHide();
    };

    const handlePointerMove = () => {
      setVisible((prev) => (prev ? prev : true));
      const now = performance.now();
      if (now - lastMoveScheduleRef.current > 200) {
        lastMoveScheduleRef.current = now;
        scheduleAutoHide();
      }
    };

    scheduleAutoHide();

    window.addEventListener("pointerdown", handleImmediateInteraction, {
      passive: true,
    });
    window.addEventListener("keydown", handleImmediateInteraction, {
      passive: true,
    });
    window.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });

    return () => {
      clearHideTimer();
      window.removeEventListener("pointerdown", handleImmediateInteraction);
      window.removeEventListener("keydown", handleImmediateInteraction);
      window.removeEventListener("pointermove", handlePointerMove);
    };
  }, [open, inactivityTimeoutMs, shouldEnableInactivityTimer]);

  // Close with smooth bottom-to-top directional motion on outside click/tap or Escape
  useEffect(() => {
    if (!open) return;

    const handlePointerDownOutside = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDownOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDownOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleToggleButton = useCallback(() => {
    setVisible((prev) => (prev ? prev : true));
    setOpen((prev) => !prev);
  }, []);

  const effectiveVisible =
    controlledVisible !== undefined
      ? controlledVisible
      : effectiveAutoHideOnScroll && isScrolling
        ? false
        : visible;
  const isMenuButtonVisible = effectiveVisible || open;
  const standaloneFade =
    effectiveAutoHideOnScroll && controlledVisible === undefined;

  return (
    <div
      ref={containerRef}
      data-testid="liquid-glass-more-container"
      data-visible={isMenuButtonVisible ? "true" : "false"}
      data-scrolling={isScrolling ? "true" : "false"}
      onPointerEnter={() => {
        isHoveredRef.current = true;
        if (shouldEnableInactivityTimer) {
          setVisible((prev) => (prev ? prev : true));
        }
      }}
      onPointerLeave={() => {
        isHoveredRef.current = false;
      }}
      className={`${className} w-9 h-9 flex flex-col items-end`}
    >
      <ThreeDotButton
        open={open}
        visible={effectiveVisible}
        standaloneFade={standaloneFade}
        theme={theme}
        onClick={handleToggleButton}
      />

      {/* Dropdown Card attached right below the circular button with a 2.5px gap & zero shadow/filter */}
      <DirectionalMotionBlur
        open={open}
        testId="liquid-glass-more-popup"
        className="absolute top-[calc(100%+2.5px)] right-0 z-40"
      >
        <div
          style={FROSTED_GLASS_PILL_STYLE}
          className={`relative w-[228px] rounded-[20px] px-4 py-3 outline-none ${tokens.menuCardSurfaceClass}`}
        >
          <div className="flex flex-col gap-2.5">
            {/* Row 1: Reusable OnOffToggle (used for Transparent or custom boolean setting) */}
            {onTransparentFillChange && transparentFill !== undefined && (
              <ThreeDotMenuItem
                label={onOffLabel}
                theme={theme}
                testId="menu-row-transparent"
              >
                <OnOffToggle
                  checked={transparentFill}
                  onChange={onTransparentFillChange}
                  theme={theme}
                  ariaLabel="Toggle girl transparent fill"
                  testId="liquid-glass-transparent-switch"
                />
              </ThreeDotMenuItem>
            )}

            {/* Row 2: Voice Speed (Reusable VoiceSpeedControl gated by actual microphone detection) */}
            {onSpeechSpeedMultiplierChange && (
              <ThreeDotMenuItem
                label="Voice Speed"
                theme={theme}
                testId="menu-row-voice-speed"
              >
                <VoiceSpeedControl
                  speechSpeedMultiplier={speechSpeedMultiplier}
                  onSpeechSpeedMultiplierChange={onSpeechSpeedMultiplierChange}
                  voiceModeActive={voiceModeActive}
                  onVoiceModeActiveChange={onVoiceModeActiveChange}
                  onMicNotificationChange={setMicNotification}
                  theme={theme}
                  variant="menu-row"
                  testId="menu-speech-speed-control"
                />
              </ThreeDotMenuItem>
            )}

            {/* Row 3: Theme (Reusable ThemeToggle component) */}
            {onThemeChange && (
              <ThreeDotMenuItem
                label="Theme"
                theme={theme}
                testId="menu-row-theme"
              >
                <ThemeToggle
                  theme={theme}
                  onThemeChange={onThemeChange}
                  testId="menu-theme-toggle"
                />
              </ThreeDotMenuItem>
            )}

            {/* Optional custom dropdown items when used in other parts of the codebase */}
            {children}
          </div>

          {/* Floating notification pop-up when microphone is not detected or not enabled */}
          {micNotification && (
            <div
              role="status"
              data-testid="mic-status-notification"
              onClick={() => setMicNotification(null)}
              className={`mt-2.5 flex items-center gap-2 rounded-xl px-3 py-2 text-[11.5px] leading-tight font-medium cursor-pointer transition-opacity duration-200 ${tokens.notificationBannerClass}`}
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-500" />
              <span>{micNotification}</span>
            </div>
          )}
        </div>
      </DirectionalMotionBlur>
    </div>
  );
}

export const ThreeDotMenu = memo(ThreeDotMenuComponent);
ThreeDotMenu.displayName = "ThreeDotMenu";

export const LiquidGlassMoreMenu = ThreeDotMenu;
export default ThreeDotMenu;
