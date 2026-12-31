import React, { useCallback, useEffect, useRef } from "react";

/**
 * Industry-standard Apple UIKit `UIImpactFeedbackGenerator.FeedbackStyle` constants.
 */
export enum ImpactFeedbackStyle {
  Light = "light",
  Medium = "medium",
  Heavy = "heavy",
  Soft = "soft",
  Rigid = "rigid",
}

/**
 * Industry-standard Apple UIKit `UINotificationFeedbackGenerator.FeedbackType` constants.
 */
export enum NotificationFeedbackType {
  Success = "success",
  Warning = "warning",
  Error = "error",
}

/**
 * Unified industrial haptic feedback preset taxonomy combining:
 * - Impact styles: `'light' | 'medium' | 'heavy' | 'soft' | 'rigid'`
 * - Tactile feel aliases: `'smooth' | 'hard'`
 * - Selection & Notification types: `'selection' | 'success' | 'warning' | 'error'`
 */
export type HapticFeedbackType =
  | "light"
  | "medium"
  | "heavy"
  | "soft"
  | "rigid"
  | "smooth"
  | "hard"
  | "selection"
  | "success"
  | "warning"
  | "error";

export interface HapticPresetDefinition {
  id: HapticFeedbackType;
  /** Industry standard classification */
  category: "impact" | "selection" | "notification";
  /** Base vibration pattern in milliseconds (duration or [vibrate, pause, vibrate, ...]) */
  pattern: number[];
  /** Default intensity scale (0.1 .. 2.0) */
  defaultIntensity: number;
  /** Human-readable description of the tactile sensation */
  description: string;
}

/**
 * Industry-calibrated vibration patterns (in milliseconds) mapped to Web Vibration API.
 */
export const HAPTIC_PRESETS: Record<
  HapticFeedbackType,
  HapticPresetDefinition
> = {
  light: {
    id: "light",
    category: "impact",
    pattern: [10],
    defaultIntensity: 0.85,
    description: "Subtle, lightweight UI tap (UIImpactFeedbackStyleLight)",
  },
  medium: {
    id: "medium",
    category: "impact",
    pattern: [20],
    defaultIntensity: 1.0,
    description:
      "Balanced standard mechanical tap (UIImpactFeedbackStyleMedium)",
  },
  heavy: {
    id: "heavy",
    category: "impact",
    pattern: [38],
    defaultIntensity: 1.25,
    description:
      "Strong, high-mass impact confirmation (UIImpactFeedbackStyleHeavy)",
  },
  soft: {
    id: "soft",
    category: "impact",
    pattern: [8, 20, 12],
    defaultIntensity: 0.8,
    description: "Gentle, cushioned elastic pulse (UIImpactFeedbackStyleSoft)",
  },
  rigid: {
    id: "rigid",
    category: "impact",
    pattern: [7],
    defaultIntensity: 1.1,
    description:
      "Crisp, sharp, low-elasticity snap (UIImpactFeedbackStyleRigid)",
  },
  smooth: {
    id: "smooth",
    category: "impact",
    pattern: [6, 16, 10],
    defaultIntensity: 0.85,
    description:
      "Silky two-step wave transition for fluid toggle state changes",
  },
  hard: {
    id: "hard",
    category: "impact",
    pattern: [34],
    defaultIntensity: 1.2,
    description: "Firm, decisive tactile thud for prominent actions",
  },
  selection: {
    id: "selection",
    category: "selection",
    pattern: [6],
    defaultIntensity: 0.75,
    description:
      "Delicate micro-tick for discrete switch/picker changes (UISelectionFeedbackGenerator)",
  },
  success: {
    id: "success",
    category: "notification",
    pattern: [10, 32, 16],
    defaultIntensity: 1.0,
    description:
      "Positive double-pulse confirmation (UINotificationFeedbackTypeSuccess)",
  },
  warning: {
    id: "warning",
    category: "notification",
    pattern: [18, 38, 18],
    defaultIntensity: 1.1,
    description:
      "Alerting twin-pulse caution (UINotificationFeedbackTypeWarning)",
  },
  error: {
    id: "error",
    category: "notification",
    pattern: [22, 32, 22, 32, 28],
    defaultIntensity: 1.2,
    description:
      "Triple-pulse rejection feedback (UINotificationFeedbackTypeError)",
  },
};

export interface HapticResolveOptions {
  /** Preset haptic type (default: `'soft'`) */
  type?: HapticFeedbackType;
  /** Optional custom vibration duration (ms) or pulse-pause-pulse array overriding `type` */
  pattern?: number | number[];
  /** Optional intensity multiplier (`0.1` to `2.0`, default `1.0`) */
  intensity?: number;
}

/**
 * Pure function that resolves and scales a haptic vibration pattern (in ms)
 * from either an industry preset (`type`) or a custom `pattern` and `intensity`.
 */
export function resolveHapticPattern(
  options: HapticResolveOptions = {}
): number[] {
  const { type = "soft", pattern, intensity = 1.0 } = options;
  const clampedIntensity = Math.max(0.1, Math.min(2.0, intensity));

  const rawPattern: number[] =
    pattern !== undefined
      ? Array.isArray(pattern)
        ? pattern
        : [pattern]
      : (HAPTIC_PRESETS[type]?.pattern ?? HAPTIC_PRESETS.soft.pattern);

  return rawPattern
    .map((ms, index) => {
      const safeMs = Math.max(0, Number.isFinite(ms) ? ms : 0);
      if (safeMs === 0) return 0;
      // Even indices are vibration pulses (scaled by intensity); odd indices are pauses
      if (index % 2 === 0) {
        return Math.max(
          2,
          Math.min(200, Math.round(safeMs * clampedIntensity))
        );
      }
      return Math.max(4, Math.min(250, Math.round(safeMs)));
    })
    .filter((ms) => ms > 0);
}

export interface MobileDetectionEnv {
  userAgent?: string;
  maxTouchPoints?: number;
  hasCoarsePointer?: boolean;
  viewportWidth?: number;
}

/**
 * Pure function that determines whether the current environment is a mobile or
 * touch-capable device where tactile haptic confirmation should fire.
 */
export function detectMobileTactileDevice(env?: MobileDetectionEnv): boolean {
  if (env) {
    const ua = env.userAgent ?? "";
    const isMobileUA = /Android|iPhone|iPad|iPod|Mobile|Touch/i.test(ua);
    const hasTouch = (env.maxTouchPoints ?? 0) > 0;
    const isCoarse = Boolean(env.hasCoarsePointer);
    const isCompactViewport =
      env.viewportWidth !== undefined && env.viewportWidth <= 768;
    return isMobileUA || hasTouch || isCoarse || isCompactViewport;
  }

  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }

  const ua = navigator.userAgent || "";
  const isMobileUA = /Android|iPhone|iPad|iPod|Mobile|Touch/i.test(ua);
  const hasTouch = (navigator.maxTouchPoints ?? 0) > 0;
  const isCoarse =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches;
  const isCompactViewport = window.innerWidth <= 768;

  return isMobileUA || hasTouch || isCoarse || isCompactViewport;
}

export interface TriggerHapticOptions extends HapticResolveOptions {
  /** Whether haptics are enabled (default: `true`) */
  enabled?: boolean;
  /** Restrict vibration to mobile / touch devices (default: `true`) */
  mobileOnly?: boolean;
  /** Optional custom navigator override for testing */
  navigatorOverride?: { vibrate?: (pattern: number | number[]) => boolean };
  /** Optional mobile environment override for testing */
  mobileEnvOverride?: MobileDetectionEnv;
}

export interface TriggerHapticResult {
  triggered: boolean;
  type: HapticFeedbackType;
  pattern: number[];
  isMobile: boolean;
}

/**
 * Triggers tactile vibration feedback using the Web Vibration API (`navigator.vibrate`)
 * when supported and permitted by device constraints.
 */
export function triggerHapticFeedback(
  options: TriggerHapticOptions = {}
): TriggerHapticResult {
  const {
    type = "soft",
    pattern,
    intensity = 1.0,
    enabled = true,
    mobileOnly = true,
    navigatorOverride,
    mobileEnvOverride,
  } = options;

  const resolvedPattern = resolveHapticPattern({ type, pattern, intensity });
  const isMobile = detectMobileTactileDevice(mobileEnvOverride);

  if (!enabled || resolvedPattern.length === 0) {
    return {
      triggered: false,
      type,
      pattern: resolvedPattern,
      isMobile,
    };
  }

  if (mobileOnly && !isMobile) {
    return {
      triggered: false,
      type,
      pattern: resolvedPattern,
      isMobile,
    };
  }

  const nav =
    navigatorOverride ??
    (typeof navigator !== "undefined" ? navigator : undefined);

  if (nav && typeof nav.vibrate === "function") {
    try {
      const payload =
        resolvedPattern.length === 1 ? resolvedPattern[0] : resolvedPattern;
      const ok = nav.vibrate(payload);
      return {
        triggered: Boolean(ok),
        type,
        pattern: resolvedPattern,
        isMobile,
      };
    } catch {
      return {
        triggered: false,
        type,
        pattern: resolvedPattern,
        isMobile,
      };
    }
  }

  return {
    triggered: false,
    type,
    pattern: resolvedPattern,
    isMobile,
  };
}

export interface UseHapticFeedbackOptions {
  /** Default haptic preset type (default: `'soft'`) */
  defaultType?: HapticFeedbackType;
  /** Default intensity scale (`0.1` .. `2.0`, default: `1.0`) */
  defaultIntensity?: number;
  /** Whether haptics are enabled (default: `true`) */
  enabled?: boolean;
  /** Whether to only vibrate on mobile/touch devices (default: `true`) */
  mobileOnly?: boolean;
}

/**
 * Reusable React hook for triggering industrial haptic feedback anywhere in the codebase.
 */
export function useHapticFeedback(options: UseHapticFeedbackOptions = {}) {
  const {
    defaultType = "soft",
    defaultIntensity = 1.0,
    enabled = true,
    mobileOnly = true,
  } = options;

  const triggerHaptic = useCallback(
    (override?: TriggerHapticOptions) => {
      return triggerHapticFeedback({
        type: override?.type ?? defaultType,
        pattern: override?.pattern,
        intensity: override?.intensity ?? defaultIntensity,
        enabled: override?.enabled ?? enabled,
        mobileOnly: override?.mobileOnly ?? mobileOnly,
      });
    },
    [defaultType, defaultIntensity, enabled, mobileOnly]
  );

  const triggerImpact = useCallback(
    (
      style:
        | ImpactFeedbackStyle
        | "light"
        | "medium"
        | "heavy"
        | "soft"
        | "rigid"
        | "smooth"
        | "hard" = "soft",
      intensity?: number
    ) => {
      return triggerHaptic({ type: style, intensity });
    },
    [triggerHaptic]
  );

  const triggerSelection = useCallback(() => {
    return triggerHaptic({ type: "selection" });
  }, [triggerHaptic]);

  const triggerNotification = useCallback(
    (
      type:
        NotificationFeedbackType | "success" | "warning" | "error" = "success"
    ) => {
      return triggerHaptic({ type });
    },
    [triggerHaptic]
  );

  return {
    triggerHaptic,
    triggerImpact,
    triggerSelection,
    triggerNotification,
  };
}

export interface HapticFeedbackProps {
  /** Haptic preset type (`'light' | 'medium' | 'heavy' | 'soft' | 'rigid' | 'smooth' | 'hard' | 'selection' | 'success' | 'warning' | 'error'`) */
  type?: HapticFeedbackType;
  /** Optional distinct haptic preset when a watched boolean value transitions to `true` (e.g. toggle ON) */
  onType?: HapticFeedbackType;
  /** Optional distinct haptic preset when a watched boolean value transitions to `false` (e.g. toggle OFF) */
  offType?: HapticFeedbackType;
  /** Optional custom vibration duration (ms) or pulse-pause-pulse array */
  pattern?: number | number[];
  /** Dynamic intensity multiplier (`0.1` to `2.0`, default: `1.0`) */
  intensity?: number;
  /** Enable or disable vibration feedback (default: `true`) */
  enabled?: boolean;
  /** Restrict vibration to mobile/touch devices (default: `true`) */
  mobileOnly?: boolean;
  /** Watched state value (e.g. `checked` boolean on a toggle); triggers haptic confirmation whenever it changes */
  watchValue?: unknown;
  /** Trigger haptic feedback on pointer down (default: `false`) */
  triggerOnPointerDown?: boolean;
  /** Trigger haptic feedback on click (default: `false` when `watchValue` is used, otherwise `true`) */
  triggerOnClick?: boolean;
  /** Callback invoked whenever a haptic pulse is evaluated */
  onHapticTrigger?: (result: TriggerHapticResult) => void;
  /** Optional test ID */
  testId?: string;
  /** Optional className for wrapper when wrapping children */
  className?: string;
  /** Optional interactive children to enhance with tactile feedback */
  children?: React.ReactNode;
}

/**
 * Reusable, dynamic `<HapticFeedback>` component:
 * - Can wrap any toggle, button, or UI control in the codebase or watch `watchValue` (such as `checked`)
 *   to provide automatic tactile confirmation on state changes.
 * - Supports all industrial haptic types (`'light'`, `'medium'`, `'heavy'`, `'soft'`, `'rigid'`,
 *   `'smooth'`, `'hard'`, `'selection'`, `'success'`, `'warning'`, `'error'`) as well as custom
 *   `pattern` arrays and `intensity` scaling.
 */
export const HapticFeedback: React.FC<HapticFeedbackProps> = ({
  type = "soft",
  onType,
  offType,
  pattern,
  intensity = 1.0,
  enabled = true,
  mobileOnly = true,
  watchValue,
  triggerOnPointerDown = false,
  triggerOnClick,
  onHapticTrigger,
  testId = "haptic-feedback-wrapper",
  className = "inline-flex",
  children,
}) => {
  const hasWatchValue = watchValue !== undefined;
  const prevWatchValueRef = useRef<unknown>(watchValue);
  const onHapticTriggerRef = useRef(onHapticTrigger);
  onHapticTriggerRef.current = onHapticTrigger;

  const fireHaptic = useCallback(
    (resolvedType: HapticFeedbackType) => {
      const res = triggerHapticFeedback({
        type: resolvedType,
        pattern,
        intensity,
        enabled,
        mobileOnly,
      });
      onHapticTriggerRef.current?.(res);
      return res;
    },
    [pattern, intensity, enabled, mobileOnly]
  );

  // Fire subtle tactile confirmation whenever the watched state (e.g. toggle checked) changes
  useEffect(() => {
    if (!hasWatchValue) return;
    if (prevWatchValueRef.current === watchValue) return;
    prevWatchValueRef.current = watchValue;

    const effectiveType =
      typeof watchValue === "boolean"
        ? watchValue
          ? (onType ?? type)
          : (offType ?? type)
        : type;

    fireHaptic(effectiveType);
  }, [watchValue, hasWatchValue, type, onType, offType, fireHaptic]);

  if (!children) {
    return null;
  }

  const shouldTriggerClick = triggerOnClick ?? !hasWatchValue;

  return (
    <span
      data-testid={testId}
      data-haptic-type={type}
      data-haptic-enabled={enabled ? "true" : "false"}
      className={className}
      onPointerDownCapture={() => {
        if (triggerOnPointerDown && enabled) {
          fireHaptic(type);
        }
      }}
      onClickCapture={() => {
        if (shouldTriggerClick && enabled) {
          fireHaptic(type);
        }
      }}
    >
      {children}
    </span>
  );
};

export default HapticFeedback;
