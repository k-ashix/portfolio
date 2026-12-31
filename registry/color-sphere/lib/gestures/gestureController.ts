import { EulerRotation, GestureControllerConfig } from "../types";

export interface PointerReleaseResult {
  /** True if the gesture was a clean tap (should select color), false if it was a drag rotation */
  isTap: boolean;
  /** Pointer release client coordinates */
  clientX: number;
  clientY: number;
  /** Total pointer travel distance in pixels */
  totalTravelPx: number;
}

/**
 * Pure, framework-agnostic gesture & rotation controller for ColorSphere.
 * - Maps horizontal (dx) and vertical (dy) drag gestures to both positive and negative Y/X rotation.
 * - Prevents taps from being misinterpreted as rotation gestures via strict travel/duration thresholds.
 * - Dismisses idle auto-rotation immediately when the user interacts with the sphere,
 *   and smoothly resumes idle auto-rotation after a brief period of inactivity so they never fight.
 */
export const DEFAULT_DRAG_SENSITIVITY = 0.0092;
export const DEFAULT_INERTIA_DAMPING = 6.2;
export const DEFAULT_IDLE_RESUME_DELAY_MS = 1000;
export const DEFAULT_IDLE_SPEED_X = 0.16;
export const DEFAULT_IDLE_SPEED_Y = 0.72;

export class SphereGestureController {
  private rotation: EulerRotation = { x: 0, y: 0 };
  private velocity: EulerRotation = { x: 0, y: 0 };

  private isPointerDown = false;
  private hasExceededTapThreshold = false;
  private startX = 0;
  private startY = 0;
  private lastX = 0;
  private lastY = 0;
  private totalTravelPx = 0;
  private pointerDownTimeMs = 0;
  private lastInteractionEndTimeMs = -Infinity;

  private dragSensitivity: number;
  private tapDistanceThresholdPx: number;
  private tapDurationThresholdMs: number;
  private inertiaDamping: number;
  private enableIdleRotation: boolean;
  private idleResumeDelayMs: number;
  private idleSpeedX: number;
  private idleSpeedY: number;

  constructor(config?: GestureControllerConfig) {
    this.dragSensitivity = config?.dragSensitivity ?? DEFAULT_DRAG_SENSITIVITY;
    this.tapDistanceThresholdPx = config?.tapDistanceThresholdPx ?? 6;
    this.tapDurationThresholdMs = config?.tapDurationThresholdMs ?? 380;
    this.inertiaDamping = config?.inertiaDamping ?? DEFAULT_INERTIA_DAMPING;
    this.enableIdleRotation = config?.enableIdleRotation ?? true;
    this.idleResumeDelayMs =
      config?.idleResumeDelayMs ?? DEFAULT_IDLE_RESUME_DELAY_MS;
    this.idleSpeedX = config?.idleSpeedX ?? DEFAULT_IDLE_SPEED_X;
    this.idleSpeedY = config?.idleSpeedY ?? DEFAULT_IDLE_SPEED_Y;
  }

  public updateConfig(config: Partial<GestureControllerConfig>): void {
    if (typeof config.dragSensitivity === "number")
      this.dragSensitivity = config.dragSensitivity;
    if (typeof config.tapDistanceThresholdPx === "number") {
      this.tapDistanceThresholdPx = config.tapDistanceThresholdPx;
    }
    if (typeof config.tapDurationThresholdMs === "number") {
      this.tapDurationThresholdMs = config.tapDurationThresholdMs;
    }
    if (typeof config.inertiaDamping === "number")
      this.inertiaDamping = config.inertiaDamping;
    if (typeof config.enableIdleRotation === "boolean") {
      this.enableIdleRotation = config.enableIdleRotation;
    }
    if (typeof config.idleResumeDelayMs === "number") {
      this.idleResumeDelayMs = config.idleResumeDelayMs;
    }
    if (typeof config.idleSpeedX === "number")
      this.idleSpeedX = config.idleSpeedX;
    if (typeof config.idleSpeedY === "number")
      this.idleSpeedY = config.idleSpeedY;
  }

  public setRotation(rotation: EulerRotation): void {
    this.rotation.x = rotation.x;
    this.rotation.y = rotation.y;
    this.velocity.x = 0;
    this.velocity.y = 0;
  }

  public getRotation(): EulerRotation {
    return { x: this.rotation.x, y: this.rotation.y };
  }

  public isDragging(): boolean {
    return this.isPointerDown && this.hasExceededTapThreshold;
  }

  public isInteracting(): boolean {
    return this.isPointerDown;
  }

  /**
   * Begins tracking a pointer/touch interaction on the sphere surface.
   * Immediately halts inertia and pauses idle auto-rotation.
   */
  public onPointerDown(
    clientX: number,
    clientY: number,
    nowMs: number = Date.now()
  ): void {
    this.isPointerDown = true;
    this.hasExceededTapThreshold = false;
    this.startX = clientX;
    this.startY = clientY;
    this.lastX = clientX;
    this.lastY = clientY;
    this.totalTravelPx = 0;
    this.pointerDownTimeMs = nowMs;
    this.velocity.x = 0;
    this.velocity.y = 0;
  }

  /**
   * Processes pointer/touch movement.
   * Rotation only engages once movement exceeds `tapDistanceThresholdPx` so taps
   * never jitter or get misinterpreted as rotation gestures.
   */
  public onPointerMove(
    clientX: number,
    clientY: number,
    nowMs: number = Date.now()
  ): boolean {
    if (!this.isPointerDown) return false;

    const dxFromStart = clientX - this.startX;
    const dyFromStart = clientY - this.startY;
    const distFromStart = Math.hypot(dxFromStart, dyFromStart);

    const stepDx = clientX - this.lastX;
    const stepDy = clientY - this.lastY;
    this.totalTravelPx += Math.hypot(stepDx, stepDy);

    this.lastX = clientX;
    this.lastY = clientY;

    if (!this.hasExceededTapThreshold) {
      if (
        distFromStart < this.tapDistanceThresholdPx &&
        this.totalTravelPx < this.tapDistanceThresholdPx
      ) {
        // Still within tap threshold: do NOT rotate the sphere so tap selection is exact
        return false;
      }
      this.hasExceededTapThreshold = true;
    }

    // Map horizontal movement to +/- Y rotation and vertical movement to +/- X rotation
    const deltaRotY = stepDx * this.dragSensitivity;
    const deltaRotX = stepDy * this.dragSensitivity;

    this.rotation.y += deltaRotY;
    this.rotation.x += deltaRotX;

    // Track instantaneous angular velocity for smooth kinematic release damping
    this.velocity.y = deltaRotY * 42;
    this.velocity.x = deltaRotX * 42;
    this.lastInteractionEndTimeMs = nowMs;

    return true;
  }

  /**
   * Ends the current pointer gesture and determines whether it was a tap (selection) or drag (rotation).
   */
  public onPointerUp(
    clientX: number,
    clientY: number,
    nowMs: number = Date.now()
  ): PointerReleaseResult {
    const wasDown = this.isPointerDown;
    const durationMs = nowMs - this.pointerDownTimeMs;
    const distFromStart = Math.hypot(
      clientX - this.startX,
      clientY - this.startY
    );

    const isTap =
      wasDown &&
      !this.hasExceededTapThreshold &&
      distFromStart < this.tapDistanceThresholdPx &&
      this.totalTravelPx < this.tapDistanceThresholdPx &&
      durationMs <= this.tapDurationThresholdMs;

    this.isPointerDown = false;
    this.lastInteractionEndTimeMs = nowMs;

    if (isTap) {
      this.velocity.x = 0;
      this.velocity.y = 0;
    }

    return {
      isTap,
      clientX,
      clientY,
      totalTravelPx: this.totalTravelPx,
    };
  }

  /**
   * Advances inertia damping and idle auto-rotation by `deltaSeconds`.
   * When the user is interacting, auto-rotation is completely suppressed.
   * After interaction ends, auto-rotation smoothly ramps back up after `idleResumeDelayMs`.
   */
  public step(deltaSeconds: number, nowMs: number = Date.now()): EulerRotation {
    const dt = Math.min(Math.max(deltaSeconds, 0), 0.1);

    if (this.isPointerDown) {
      return { x: this.rotation.x, y: this.rotation.y };
    }

    // Apply smooth exponential damping to release inertia
    const decay = Math.exp(-this.inertiaDamping * dt);
    if (Math.abs(this.velocity.x) > 1e-4 || Math.abs(this.velocity.y) > 1e-4) {
      this.rotation.x += this.velocity.x * dt;
      this.rotation.y += this.velocity.y * dt;
      this.velocity.x *= decay;
      this.velocity.y *= decay;
    } else {
      this.velocity.x = 0;
      this.velocity.y = 0;
    }

    // Smoothly blend in idle auto-rotation after the inactivity window
    if (this.enableIdleRotation) {
      const timeSinceInteraction = nowMs - this.lastInteractionEndTimeMs;
      if (timeSinceInteraction >= this.idleResumeDelayMs) {
        // Smooth 600ms ramp-in so auto-rotation never snaps
        const rampProgress = Math.min(
          1,
          (timeSinceInteraction - this.idleResumeDelayMs) / 600
        );
        const smoothBlend =
          rampProgress * rampProgress * (3 - 2 * rampProgress);

        this.rotation.y += this.idleSpeedY * smoothBlend * dt;
        // Gentle harmonic oscillation on X so both hemispheres glide smoothly into view
        this.rotation.x +=
          Math.sin(this.rotation.y * 0.65) * this.idleSpeedX * smoothBlend * dt;
      }
    }

    return { x: this.rotation.x, y: this.rotation.y };
  }

  public resetAll(): void {
    this.isPointerDown = false;
    this.hasExceededTapThreshold = false;
    this.totalTravelPx = 0;
    this.velocity.x = 0;
    this.velocity.y = 0;
    this.lastInteractionEndTimeMs = -Infinity;
  }
}
