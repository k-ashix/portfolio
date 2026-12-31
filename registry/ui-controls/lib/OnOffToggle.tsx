import React, { useEffect, useRef, useState } from "react";
import { getThemeTokens, ThemeMode } from "./Theme";
import {
  HapticFeedback,
  HapticFeedbackType,
  TriggerHapticResult,
} from "./HapticFeedback";

export interface OnOffToggleProps {
  /** Whether the toggle switch is currently ON (`true`) or OFF (`false`) */
  checked: boolean;
  /** Callback invoked with the next boolean state when clicked */
  onChange: (nextChecked: boolean) => void;
  /** Current theme mode ('light' | 'dark') for surface adaptation */
  theme?: ThemeMode;
  /** Accessible label for screen readers */
  ariaLabel?: string;
  /** Optional data-testid for automated testing */
  testId?: string;
  /** Optional disabled state */
  disabled?: boolean;
  /** Custom label when ON (default: 'ON') */
  onLabel?: string;
  /** Custom label when OFF (default: 'OFF') */
  offLabel?: string;
  /** Optional className override */
  className?: string;
  /** Enable or disable tactile haptic vibration feedback on state change (default: `true`) */
  haptic?: boolean;
  /** Industrial haptic preset type (default: `'soft'`) */
  hapticType?: HapticFeedbackType;
  /** Optional haptic preset when toggling ON (default: `'soft'`) */
  hapticOnType?: HapticFeedbackType;
  /** Optional haptic preset when toggling OFF (default: `'light'`) */
  hapticOffType?: HapticFeedbackType;
  /** Optional custom vibration duration (ms) or pulse array */
  hapticPattern?: number | number[];
  /** Optional dynamic haptic intensity multiplier (`0.1` .. `2.0`, default: `1.0`) */
  hapticIntensity?: number;
  /** Restrict haptic vibration to mobile/touch devices (default: `true`) */
  hapticMobileOnly?: boolean;
  /** Optional callback invoked when haptic feedback is evaluated on state change */
  onHapticTrigger?: (result: TriggerHapticResult) => void;
}

/**
 * Reusable, standalone tactile On/Off switch component (`OnOffToggle`).
 * - Zero-flash, cinematic track transition:
 *   Uses a persistent soft neutral gray base track and a GPU-composited soft emerald
 *   overlay (`#43c75c`) that cross-fades strictly via `opacity` (`380ms cubic-bezier(0.22, 1, 0.36, 1)`)
 *   directly from `checked`, preventing any 1-frame color flash or gradient snap.
 * - Zero-jitter decoupled thumb motion:
 *   1. Outer carrier handles only horizontal travel (`translate3d`) with an uninterrupted
 *      `380ms cubic-bezier(0.22, 1, 0.36, 1)` glide curve.
 *   2. Inner circular thumb (`26px × 26px`) handles only the gentle radial contraction (`scale(0.84)`)
 *      during press/mid-glide and soft expansion back to `scale(1)`, so scaling never interrupts
 *      or resets the horizontal glide transition.
 * - Mobile tactile confirmation via the reusable `<HapticFeedback>` component.
 */
export const OnOffToggle: React.FC<OnOffToggleProps> = ({
  checked,
  onChange,
  theme = "light",
  ariaLabel = "Toggle setting",
  testId = "on-off-toggle",
  disabled = false,
  onLabel = "ON",
  offLabel = "OFF",
  className = "",
  haptic = true,
  hapticType = "soft",
  hapticOnType = "soft",
  hapticOffType = "light",
  hapticPattern,
  hapticIntensity = 1.0,
  hapticMobileOnly = true,
  onHapticTrigger,
}) => {
  const tokens = getThemeTokens(theme);
  const [isPressed, setIsPressed] = useState<boolean>(false);
  const [isMidGlide, setIsMidGlide] = useState<boolean>(false);
  const prevCheckedRef = useRef<boolean>(checked);

  useEffect(() => {
    if (prevCheckedRef.current === checked) {
      return;
    }
    prevCheckedRef.current = checked;
    setIsMidGlide(true);

    const settleTimer = window.setTimeout(() => {
      setIsMidGlide(false);
    }, 170);

    return () => {
      window.clearTimeout(settleTimer);
    };
  }, [checked]);

  const isDark = tokens.isDark;
  const translateX = checked ? 34 : 0;
  const isContracted = isPressed || isMidGlide;
  const thumbScale = isContracted ? 0.84 : 1;
  const shadowScale = isContracted ? 0.78 : 1;

  const baseTrackBg = isDark ? "#3a3836" : "#d5d7da";
  const baseTrackBorder = checked
    ? isDark
      ? "rgba(67, 199, 92, 0.38)"
      : "rgba(52, 178, 77, 0.28)"
    : isDark
      ? "rgba(255, 255, 255, 0.08)"
      : "rgba(0, 0, 0, 0.06)";

  return (
    <HapticFeedback
      type={hapticType}
      onType={hapticOnType}
      offType={hapticOffType}
      pattern={hapticPattern}
      intensity={hapticIntensity}
      enabled={haptic && !disabled}
      mobileOnly={hapticMobileOnly}
      watchValue={checked}
      triggerOnClick={false}
      onHapticTrigger={onHapticTrigger}
      testId={`${testId}-haptic`}
    >
      <button
        type="button"
        role="switch"
        data-testid={testId}
        data-state={checked ? "checked" : "unchecked"}
        aria-checked={checked}
        aria-label={ariaLabel}
        disabled={disabled}
        onPointerDown={() => {
          if (!disabled) {
            setIsPressed(true);
          }
        }}
        onPointerUp={() => setIsPressed(false)}
        onPointerLeave={() => setIsPressed(false)}
        onPointerCancel={() => setIsPressed(false)}
        onClick={() => {
          if (!disabled) {
            setIsPressed(false);
            onChange(!checked);
          }
        }}
        style={{
          backgroundColor: baseTrackBg,
          borderColor: baseTrackBorder,
          transition:
            "background-color 380ms cubic-bezier(0.22, 1, 0.36, 1), border-color 380ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className={`relative inline-flex items-center w-[66px] h-8 shrink-0 rounded-full p-[3px] overflow-hidden select-none border outline-none shadow-none ${
          disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
        } ${className}`}
      >
        {/* Soft cinematic emerald ON layer — cross-fades smoothly via GPU opacity with zero flash */}
        <span
          aria-hidden="true"
          style={{
            backgroundColor: isDark ? "#3ec157" : "#45c85e",
            opacity: checked ? 1 : 0,
            transition: "opacity 380ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          className="pointer-events-none absolute inset-0 rounded-full"
        />

        {/* Outer horizontal glide carrier — single uninterrupted 380ms cubic-bezier translation */}
        <span
          style={{
            transform: `translate3d(${translateX}px, 0, 0)`,
            transition: "transform 380ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          className="relative z-10 flex items-center justify-center w-[26px] h-[26px] shrink-0"
        >
          {/* Clipped internal radial contact shading under the thumb */}
          <span
            aria-hidden="true"
            style={{
              transform: `translate3d(0, 1.5px, 0) scale(${shadowScale})`,
              transition: "transform 240ms cubic-bezier(0.22, 1, 0.36, 1)",
              background: isDark
                ? "radial-gradient(circle, rgba(0, 0, 0, 0.36) 0%, rgba(0, 0, 0, 0.16) 54%, rgba(0, 0, 0, 0) 74%)"
                : "radial-gradient(circle, rgba(0, 0, 0, 0.18) 0%, rgba(0, 0, 0, 0.07) 54%, rgba(0, 0, 0, 0) 74%)",
            }}
            className="pointer-events-none absolute -inset-[2px] rounded-full"
          />

          {/* Inner circular white thumb — isolated scale pulse so glide never jitters */}
          <span
            data-testid={`${testId}-thumb`}
            style={{
              transform: `scale(${thumbScale})`,
              transition: "transform 250ms cubic-bezier(0.22, 1, 0.36, 1)",
              backgroundColor: "#ffffff",
              borderColor: "rgba(0, 0, 0, 0.04)",
            }}
            className="relative z-10 w-[26px] h-[26px] rounded-full border shadow-none"
          />
        </span>

        {/* Accessible state text for screen readers */}
        <span className="sr-only">{checked ? onLabel : offLabel}</span>
      </button>
    </HapticFeedback>
  );
};

export default OnOffToggle;
