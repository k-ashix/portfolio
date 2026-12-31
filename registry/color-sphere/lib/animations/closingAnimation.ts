import { ClosingAnimationConfig, ClosingAnimationFrame } from "../types";

const DEFAULT_HOLD_DELAY_MS = 0;
const DEFAULT_CLOSE_DURATION_MS = 240;

/**
 * Smooth cubic ease-in-out curve for cinematic opening and closing motion without jitter.
 */
export function easeInOutCubic(t: number): number {
  const clamped = t < 0 ? 0 : t > 1 ? 1 : t;
  return clamped < 0.5
    ? 4 * clamped * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 3) / 2;
}

/**
 * Independent, reusable closing-animation controller for ColorSphere.
 * Handles both:
 * 1. Post-selection instant dismissal (0ms hold by default, or configurable holdDelayMs, followed by smooth easeInOut close).
 * 2. Outside-tap immediate dismissal (smooth easeInOut close without modifying the selected color).
 * Guarantees complete cleanup of timers and animation frames when cancelled or dismissed.
 */
export class ClosingAnimationController {
  private holdDelayMs: number;
  private durationMs: number;
  private holdTimerId: ReturnType<typeof setTimeout> | null = null;
  private rafId: number | null = null;
  private state: ClosingAnimationFrame = {
    progress: 0,
    scale: 1,
    opacity: 1,
    extraRotationY: 0,
    phase: "idle",
  };

  constructor(config?: ClosingAnimationConfig) {
    this.holdDelayMs = config?.holdDelayMs ?? DEFAULT_HOLD_DELAY_MS;
    this.durationMs = config?.durationMs ?? DEFAULT_CLOSE_DURATION_MS;
  }

  public setConfig(config: ClosingAnimationConfig): void {
    if (typeof config.holdDelayMs === "number") {
      this.holdDelayMs = Math.max(0, config.holdDelayMs);
    }
    if (typeof config.durationMs === "number") {
      this.durationMs = Math.max(60, config.durationMs);
    }
  }

  public getState(): ClosingAnimationFrame {
    return { ...this.state };
  }

  public isBusy(): boolean {
    return this.state.phase === "holding" || this.state.phase === "closing";
  }

  /**
   * Resets the controller to its active open state and cancels any pending timers.
   */
  public reset(): ClosingAnimationFrame {
    this.cancel();
    this.state = {
      progress: 0,
      scale: 1,
      opacity: 1,
      extraRotationY: 0,
      phase: "idle",
    };
    return this.getState();
  }

  /**
   * Schedules closing after selection (instant by default when holdDelayMs is 0).
   */
  public scheduleAfterSelection(
    onFrame: (frame: ClosingAnimationFrame) => void,
    onComplete: () => void,
    overrideDelayMs?: number
  ): void {
    this.cancel();
    const delay =
      typeof overrideDelayMs === "number"
        ? Math.max(0, overrideDelayMs)
        : this.holdDelayMs;

    if (delay === 0) {
      this.startClosingTransition(onFrame, onComplete);
      return;
    }

    this.state = {
      progress: 0,
      scale: 1,
      opacity: 1,
      extraRotationY: 0,
      phase: "holding",
    };
    onFrame(this.getState());

    this.holdTimerId = setTimeout(() => {
      this.holdTimerId = null;
      this.startClosingTransition(onFrame, onComplete);
    }, delay);
  }

  /**
   * Immediately initiates the smooth closing animation (e.g., on outside backdrop tap).
   */
  public triggerImmediateClose(
    onFrame: (frame: ClosingAnimationFrame) => void,
    onComplete: () => void
  ): void {
    this.cancel();
    this.startClosingTransition(onFrame, onComplete);
  }

  private startClosingTransition(
    onFrame: (frame: ClosingAnimationFrame) => void,
    onComplete: () => void
  ): void {
    const duration = this.durationMs;
    const startTime =
      typeof performance !== "undefined" ? performance.now() : Date.now();

    this.state = {
      progress: 0,
      scale: 1,
      opacity: 1,
      extraRotationY: 0,
      phase: "closing",
    };
    onFrame(this.getState());

    const step = () => {
      const now =
        typeof performance !== "undefined" ? performance.now() : Date.now();
      const rawT = Math.min(1, (now - startTime) / duration);
      const eased = easeInOutCubic(rawT);

      this.state = {
        progress: eased,
        scale: 1 - eased * 0.1,
        opacity: 1 - eased,
        extraRotationY: 0,
        phase: rawT < 1 ? "closing" : "completed",
      };

      onFrame(this.getState());

      if (rawT < 1) {
        if (typeof requestAnimationFrame !== "undefined") {
          this.rafId = requestAnimationFrame(step);
        } else {
          this.holdTimerId = setTimeout(step, 16);
        }
      } else {
        this.rafId = null;
        onComplete();
      }
    };

    if (typeof requestAnimationFrame !== "undefined") {
      this.rafId = requestAnimationFrame(step);
    } else {
      this.holdTimerId = setTimeout(step, 16);
    }
  }

  /**
   * Cancels any active hold timer or closing animation frame.
   */
  public cancel(): void {
    if (this.holdTimerId !== null) {
      clearTimeout(this.holdTimerId);
      this.holdTimerId = null;
    }
    if (this.rafId !== null && typeof cancelAnimationFrame !== "undefined") {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public dispose(): void {
    this.cancel();
    this.state.phase = "idle";
  }
}
