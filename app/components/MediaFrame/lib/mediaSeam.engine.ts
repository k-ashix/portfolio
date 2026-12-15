/**
 * MediaSeam Pure Domain Engine
 *
 * Dependency-free pure module containing deterministic rules for `MediaSeam`:
 *   1. Load-gated, one-shot reveal lifecycle state machine
 *   2. 2D GPU-compositor kinematic timings & native observer margins
 *   3. Theme-adaptive accent seam glow & drag-tail palette
 */

// --- CONSTANTS & THEME DEFAULTS ---

export const DEFAULT_TRAVEL_SECONDS = 0.9;
export const DEFAULT_RATE = 0.55;
export const DEFAULT_TRIGGER_AT = 0.88;
export const DEFAULT_MIN_VISIBLE_RATIO = 0.5;
export const DEFAULT_MIN_VIEWPORT_COVERAGE = 0.45;
export const DEFAULT_RADIUS = "0px";
export const DEFAULT_LOOKAHEAD_COUNT = 2;
export const DEFAULT_DECODE_CONCURRENCY = 2;

export const SEAM_SETTLE_EASE: readonly [number, number, number, number] = [
  0.3, 0, 0.15, 1,
];

export const SEAM_FADE_EASE: readonly [number, number, number, number] = [
  0.25, 0.46, 0.45, 0.94,
];

export const SEAM_FADE_START_RATIO = 0.74;
export const SEAM_FADE_BASE_SECONDS = 0.35;
export const PULL_EXTRA_SECONDS = 0.4;
export const BIAS_DELAY_BASE_SECONDS = 0.2;
export const BIAS_EXTRA_SECONDS = 0.2;

export const FILM_BIAS_INITIAL_FILTER =
  "saturate(0.25) contrast(1.22) brightness(0.88)";
export const FILM_BIAS_SETTLED_FILTER =
  "saturate(1) contrast(1) brightness(1)";

export const SEAM_OBSERVER_THRESHOLDS: readonly number[] = [
  0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.75, 0.9, 1,
];

// --- LIFECYCLE STATE MACHINE ---

export type MediaSeamPhase = "veiled" | "revealing" | "revealed";

export interface MediaSeamState {
  readonly phase: MediaSeamPhase;
  readonly viewportEntered: boolean;
  readonly mediaReady: boolean;
  readonly immediate: boolean;
}

export type MediaSeamEvent =
  | {
      readonly type: "VIEWPORT_ENTER";
      readonly aboveFold?: boolean;
      readonly reducedMotion?: boolean;
    }
  | {
      readonly type: "MEDIA_READY";
      readonly reducedMotion?: boolean;
    }
  | {
      readonly type: "ANIMATION_COMPLETE";
    }
  | {
      readonly type: "REDUCED_MOTION_ACTIVE";
    };

export function createInitialMediaSeamState(options: {
  readonly mediaReady: boolean;
  readonly reducedMotion?: boolean;
}): MediaSeamState {
  if (options.reducedMotion && options.mediaReady) {
    return {
      phase: "revealed",
      viewportEntered: true,
      mediaReady: true,
      immediate: true,
    };
  }

  return {
    phase: "veiled",
    viewportEntered: false,
    mediaReady: options.mediaReady,
    immediate: Boolean(options.reducedMotion),
  };
}

export function transitionMediaSeam(
  state: MediaSeamState,
  event: MediaSeamEvent
): MediaSeamState {
  if (state.phase === "revealed") {
    return state;
  }

  switch (event.type) {
    case "REDUCED_MOTION_ACTIVE": {
      return {
        phase: state.mediaReady ? "revealed" : "veiled",
        viewportEntered: true,
        mediaReady: state.mediaReady,
        immediate: true,
      };
    }

    case "VIEWPORT_ENTER": {
      if (state.phase === "revealing") {
        return state;
      }

      const immediate = Boolean(
        state.immediate || event.aboveFold || event.reducedMotion
      );

      if (state.mediaReady) {
        return {
          phase: immediate ? "revealed" : "revealing",
          viewportEntered: true,
          mediaReady: true,
          immediate,
        };
      }

      return {
        phase: "veiled",
        viewportEntered: true,
        mediaReady: false,
        immediate,
      };
    }

    case "MEDIA_READY": {
      if (state.phase === "revealing") {
        return state;
      }

      const immediate = Boolean(state.immediate || event.reducedMotion);

      if (state.viewportEntered || immediate) {
        return {
          phase: immediate ? "revealed" : "revealing",
          viewportEntered: state.viewportEntered || immediate,
          mediaReady: true,
          immediate,
        };
      }

      return {
        phase: "veiled",
        viewportEntered: false,
        mediaReady: true,
        immediate: false,
      };
    }

    case "ANIMATION_COMPLETE": {
      if (state.phase !== "revealing") {
        return state;
      }
      return {
        ...state,
        phase: "revealed",
      };
    }
  }
}

// --- KINEMATICS & OBSERVER MATH ---

export interface SeamTimingInput {
  readonly travel?: number;
  readonly rate?: number;
  readonly pull?: boolean;
  readonly bias?: boolean;
}

export interface SeamTimings {
  readonly clipDuration: number;
  readonly seamFadeDelay: number;
  readonly seamFadeDuration: number;
  readonly pullDuration: number;
  readonly biasDelay: number;
  readonly biasDuration: number;
  readonly totalSettleDuration: number;
}

export function clampUnit(value: number): number {
  if (!Number.isFinite(value)) {
    return DEFAULT_TRIGGER_AT;
  }
  return Math.min(1, Math.max(0, value));
}

export function computeSeamTimings(input: SeamTimingInput = {}): SeamTimings {
  const travel =
    input.travel !== undefined &&
    Number.isFinite(input.travel) &&
    input.travel > 0
      ? input.travel
      : DEFAULT_TRAVEL_SECONDS;

  const rate =
    input.rate !== undefined && Number.isFinite(input.rate) && input.rate > 0
      ? input.rate
      : DEFAULT_RATE;

  const pull = input.pull ?? true;
  const bias = input.bias ?? true;

  const clipDuration = travel / rate;
  const seamFadeDelay = (travel * SEAM_FADE_START_RATIO) / rate;
  const seamFadeDuration = SEAM_FADE_BASE_SECONDS / rate;
  const pullDuration = (travel + PULL_EXTRA_SECONDS) / rate;
  const biasDelay = BIAS_DELAY_BASE_SECONDS / rate;
  const biasDuration = (travel + BIAS_EXTRA_SECONDS) / rate;

  const totalSettleDuration = Math.max(
    clipDuration,
    seamFadeDelay + seamFadeDuration,
    pull ? pullDuration : 0,
    bias ? biasDelay + biasDuration : 0
  );

  return {
    clipDuration,
    seamFadeDelay,
    seamFadeDuration,
    pullDuration,
    biasDelay,
    biasDuration,
    totalSettleDuration,
  };
}

export function formatCubicBezier(
  curve: readonly [number, number, number, number]
): string {
  return `cubic-bezier(${curve[0]}, ${curve[1]}, ${curve[2]}, ${curve[3]})`;
}

export function formatRevealRootMargin(
  triggerAt: number = DEFAULT_TRIGGER_AT
): string {
  const normalized = clampUnit(triggerAt);
  const bottomInsetPercent = Math.round((1 - normalized) * 100);
  if (bottomInsetPercent <= 0) {
    return "0px 0px 0px 0px";
  }
  return `0px 0px -${bottomInsetPercent}% 0px`;
}

export interface VerticalFrameRect {
  readonly top: number;
  readonly bottom: number;
  readonly height: number;
}

export interface RevealZoneEvaluation {
  readonly shouldReveal: boolean;
  readonly aboveFold: boolean;
  readonly visibleFraction: number;
}

export function isFrameInRevealZone(
  rect: VerticalFrameRect,
  viewportHeight: number,
  options?: {
    readonly triggerAt?: number;
    readonly minVisibleRatio?: number;
  }
): RevealZoneEvaluation {
  if (viewportHeight <= 0 || rect.height <= 0) {
    return { shouldReveal: false, aboveFold: false, visibleFraction: 0 };
  }

  if (rect.bottom <= 0) {
    return { shouldReveal: true, aboveFold: true, visibleFraction: 0 };
  }

  const triggerAt = clampUnit(options?.triggerAt ?? DEFAULT_TRIGGER_AT);
  const minVisibleRatio = clampUnit(
    options?.minVisibleRatio ?? DEFAULT_MIN_VISIBLE_RATIO
  );
  const focalBottom = viewportHeight * triggerAt;
  if (focalBottom <= 0) {
    return { shouldReveal: false, aboveFold: false, visibleFraction: 0 };
  }

  const visibleTop = Math.max(rect.top, 0);
  const visibleBottom = Math.min(rect.bottom, focalBottom);
  const visiblePx = Math.max(0, visibleBottom - visibleTop);
  const visibleFraction = Math.min(1, visiblePx / rect.height);
  const focalCoverage = Math.min(1, visiblePx / focalBottom);

  const shouldReveal =
    visibleFraction >= minVisibleRatio ||
    focalCoverage >= DEFAULT_MIN_VIEWPORT_COVERAGE;

  return {
    shouldReveal,
    aboveFold: false,
    visibleFraction,
  };
}

export function selectLookaheadIndices(
  totalCount: number,
  activeIndex: number,
  lookahead: number = DEFAULT_LOOKAHEAD_COUNT
): readonly number[] {
  if (
    !Number.isFinite(totalCount) ||
    !Number.isFinite(activeIndex) ||
    !Number.isFinite(lookahead) ||
    totalCount <= 0
  ) {
    return [];
  }

  const count = Math.max(0, Math.floor(lookahead));
  const start = Math.floor(activeIndex) + 1;
  if (count === 0 || start >= totalCount || start < 0) {
    return [];
  }

  const end = Math.min(totalCount - 1, start + count - 1);
  const indices: number[] = [];
  for (let i = start; i <= end; i += 1) {
    indices.push(i);
  }
  return indices;
}

// --- SEAM PALETTE ---

export interface ResolvedSeamPalette {
  readonly edgeColor: string;
  readonly glowShadow: string;
  readonly tailGradient: string;
}

export function resolveSeamPalette(): ResolvedSeamPalette {
  return {
    edgeColor: "light-dark(#C92A00, #FA3600)",
    glowShadow:
      "0 0 10px 1px light-dark(rgba(143, 74, 39, 0.36), rgba(229, 191, 168, 0.44)), 0 0 32px 4px light-dark(rgba(201, 42, 0, 0.42), rgba(250, 54, 0, 0.52))",
    tailGradient:
      "linear-gradient(180deg, light-dark(rgba(143, 74, 39, 0.24), rgba(229, 191, 168, 0.3)) 0%, light-dark(rgba(201, 42, 0, 0.1), rgba(250, 54, 0, 0.11)) 50%, light-dark(rgba(201, 42, 0, 0), rgba(250, 54, 0, 0)) 100%)",
  };
}
