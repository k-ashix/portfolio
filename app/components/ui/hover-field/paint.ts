import { clamp, round3, type ResolvedDotsOptions } from "./config";
import type { DotLayout } from "./geometry";

export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface TrailPoint {
  /** Position relative to the dot canvas, in CSS px. */
  x: number;
  y: number;
  /** Frame timestamp, in ms. */
  time: number;
}

export interface DotPainter {
  readonly canvasLeft: number;
  readonly canvasTop: number;
  readonly canvasWidth: number;
  readonly canvasHeight: number;
  /** Clear the canvas and draw every dot at rest. */
  paintRest(): void;
  /** Update the rest/active color ramp and repaint in place without resetting trail state. */
  updateColors(nextRestColor: Rgba, nextActiveColor: Rgba): void;
  /** Advance the trail by one frame. Returns true while any dot is still moving. */
  step(now: number, trail: TrailPoint[], trailMs: number): boolean;
}

interface Bounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const TAU = Math.PI * 2;
const LEVELS = 10;
const MERGE_DISTANCE = 0.15;
const MAX_TRAIL_POINTS = 24;

/**
 * Resolve a CSS color (including `var()` and named colors) through the
 * browser's own color parser, using a probe element inside the field.
 */
export function resolveColor(
  probe: HTMLElement,
  value: string,
  fallbackCss: string
): Rgba {
  probe.style.color = fallbackCss;
  probe.style.color = value;
  const computed = getComputedStyle(probe).color;
  const fallback = parseColor(fallbackCss) ?? { r: 0, g: 0, b: 0, a: 1 };
  return parseColor(computed) ?? fallback;
}

function parseColor(value: string): Rgba | null {
  const rgbMatch = value.match(/rgba?\(([^)]+)\)/i);
  if (rgbMatch) {
    const parts = rgbMatch[1]
      .split(/[\s,/]+/)
      .filter(Boolean)
      .map(Number);
    if (
      parts.length < 3 ||
      parts[0] === undefined ||
      parts[1] === undefined ||
      parts[2] === undefined ||
      parts.slice(0, 3).some(Number.isNaN)
    ) {
      return null;
    }

    const alpha = parts[3];
    return {
      r: parts[0],
      g: parts[1],
      b: parts[2],
      a: alpha !== undefined && !Number.isNaN(alpha) ? clamp(alpha, 0, 1) : 1,
    };
  }

  const srgbMatch = value.match(/color\(\s*srgb\s+([^)]+)\)/i);
  if (srgbMatch) {
    const parts = srgbMatch[1]
      .split(/[\s/]+/)
      .filter(Boolean)
      .map(Number);
    if (
      parts.length < 3 ||
      parts[0] === undefined ||
      parts[1] === undefined ||
      parts[2] === undefined ||
      parts.slice(0, 3).some(Number.isNaN)
    ) {
      return null;
    }

    const alpha = parts[3];
    return {
      r: Math.round(clamp(parts[0], 0, 1) * 255),
      g: Math.round(clamp(parts[1], 0, 1) * 255),
      b: Math.round(clamp(parts[2], 0, 1) * 255),
      a: alpha !== undefined && !Number.isNaN(alpha) ? clamp(alpha, 0, 1) : 1,
    };
  }

  return null;
}

export function mergeTrailPoint(
  trail: TrailPoint[],
  x: number,
  y: number,
  time: number,
  reach: number
): void {
  const last = trail[trail.length - 1];
  if (
    last !== undefined &&
    Math.hypot(x - last.x, y - last.y) < reach * MERGE_DISTANCE
  ) {
    last.x = x;
    last.y = y;
    last.time = time;
    return;
  }

  trail.push({ x, y, time });
  if (trail.length > MAX_TRAIL_POINTS) trail.shift();
}

/**
 * Owns the dot state and all canvas drawing for one geometry.
 *
 * Each dot has two independent responses to the trail:
 * - a size/color level = strongest radial falloff across all trail points,
 *   faded by that point's age;
 * - a small displacement away from the newest trail point.
 * Both ease toward their targets on every frame.
 */
export function createDotPainter(
  canvas: HTMLCanvasElement,
  layout: DotLayout,
  dots: ResolvedDotsOptions,
  restColor: Rgba,
  activeColor: Rgba
): DotPainter | null {
  const initialContext = canvas.getContext("2d");
  if (initialContext === null) return null;
  const context: CanvasRenderingContext2D = initialContext;

  const baseX = layout.x;
  const baseY = layout.y;
  const count = baseX.length;

  const level = new Float32Array(count);
  const offsetX = new Float32Array(count);
  const offsetY = new Float32Array(count);
  const bin = new Uint8Array(count);

  const reach = dots.reach;
  const reachSquared = reach * reach;
  const push = dots.push;
  const drawPadding = Math.ceil(dots.activeSize / 2 + push + 2);

  let activeRestAlpha = restColor.a;
  const palette: string[] = [];
  const radii: number[] = [];

  function populatePalette(nextRest: Rgba, nextActive: Rgba) {
    activeRestAlpha = nextRest.a;
    palette.length = 0;
    for (let step = 0; step < LEVELS; step++) {
      const t = step / (LEVELS - 1);
      const r = Math.round(nextRest.r + (nextActive.r - nextRest.r) * t);
      const g = Math.round(nextRest.g + (nextActive.g - nextRest.g) * t);
      const b = Math.round(nextRest.b + (nextActive.b - nextRest.b) * t);
      const a = nextRest.a + (nextActive.a - nextRest.a) * t;
      palette.push(`rgba(${r},${g},${b},${round3(a)})`);
    }
  }

  populatePalette(restColor, activeColor);
  for (let step = 0; step < LEVELS; step++) {
    const t = step / (LEVELS - 1);
    radii.push(
      Math.max(0, dots.restSize + (dots.activeSize - dots.restSize) * t) / 2
    );
  }

  let previousBounds: Bounds | null = null;
  let lastFrameTime = 0;

  const { canvasWidth: width, canvasHeight: height } = layout;

  function drawRegion(
    left: number,
    top: number,
    right: number,
    bottom: number
  ) {
    if (right <= left || bottom <= top) return;

    context.save();
    context.beginPath();
    context.rect(left, top, right - left, bottom - top);
    context.clip();
    context.clearRect(left, top, right - left, bottom - top);

    for (let bucket = 0; bucket < LEVELS; bucket++) {
      if (bucket === 0 && activeRestAlpha <= 0) continue;
      const radius = radii[bucket];
      if (radius <= 0) continue;

      context.beginPath();
      let hasDots = false;
      for (let index = 0; index < count; index++) {
        if (bin[index] !== bucket) continue;

        const x = baseX[index] + offsetX[index];
        const y = baseY[index] + offsetY[index];
        if (
          x + radius < left ||
          x - radius > right ||
          y + radius < top ||
          y - radius > bottom
        ) {
          continue;
        }

        context.moveTo(x + radius, y);
        context.arc(x, y, radius, 0, TAU);
        hasDots = true;
      }

      if (hasDots) {
        context.fillStyle = palette[bucket];
        context.fill();
      }
    }

    context.restore();
  }

  function paintRest() {
    drawRegion(0, 0, width, height);
  }

  function updateColors(nextRestColor: Rgba, nextActiveColor: Rgba) {
    populatePalette(nextRestColor, nextActiveColor);
    drawRegion(0, 0, width, height);
  }

  function step(now: number, trail: TrailPoint[], trailMs: number): boolean {
    let expired = 0;
    while (expired < trail.length && now - trail[expired].time > trailMs) {
      expired++;
    }
    if (expired > 0) trail.splice(0, expired);

    const dt =
      lastFrameTime === 0
        ? 16
        : Math.min(50, Math.max(1, now - lastFrameTime));
    lastFrameTime = now;
    const alpha = 1 - Math.exp(-dt / 105);

    const pointCount = trail.length;
    let trailMinX = Infinity;
    let trailMinY = Infinity;
    let trailMaxX = -Infinity;
    let trailMaxY = -Infinity;
    for (let index = 0; index < pointCount; index++) {
      const point = trail[index];
      if (point.x < trailMinX) trailMinX = point.x;
      if (point.x > trailMaxX) trailMaxX = point.x;
      if (point.y < trailMinY) trailMinY = point.y;
      if (point.y > trailMaxY) trailMaxY = point.y;
    }
    trailMinX -= reach;
    trailMinY -= reach;
    trailMaxX += reach;
    trailMaxY += reach;

    const latest = pointCount > 0 ? trail[pointCount - 1] : null;
    const latestFreshness = latest
      ? Math.max(0, 1 - (now - latest.time) / trailMs)
      : 0;

    let moving = false;
    let anyActive = false;
    let activeMinX = Infinity;
    let activeMinY = Infinity;
    let activeMaxX = -Infinity;
    let activeMaxY = -Infinity;

    for (let index = 0; index < count; index++) {
      const x = baseX[index];
      const y = baseY[index];

      const inTrail =
        pointCount > 0 &&
        x >= trailMinX &&
        x <= trailMaxX &&
        y >= trailMinY &&
        y <= trailMaxY;

      let targetLevel = 0;
      let targetX = 0;
      let targetY = 0;

      if (inTrail) {
        for (let pointIndex = 0; pointIndex < pointCount; pointIndex++) {
          const point = trail[pointIndex];
          const dx = x - point.x;
          const dy = y - point.y;
          const distanceSquared = dx * dx + dy * dy;
          if (distanceSquared >= reachSquared) continue;

          const radial = 1 - Math.sqrt(distanceSquared) / reach;
          const temporal = clamp(1 - (now - point.time) / trailMs, 0, 1);
          const field = radial * radial * temporal * Math.sqrt(temporal);
          if (field > targetLevel) targetLevel = field;
        }

        if (latest !== null && push > 0 && latestFreshness > 0) {
          const dx = x - latest.x;
          const dy = y - latest.y;
          const distance = Math.hypot(dx, dy);
          if (distance > 0.01 && distance < reach) {
            const strength = (1 - distance / reach) * latestFreshness;
            const displacement = push * strength * strength;
            targetX = (dx / distance) * displacement;
            targetY = (dy / distance) * displacement;
          }
        }
      }

      if (
        !inTrail &&
        level[index] === 0 &&
        offsetX[index] === 0 &&
        offsetY[index] === 0
      ) {
        continue;
      }

      let nextLevel = level[index] + (targetLevel - level[index]) * alpha;
      if (Math.abs(targetLevel - nextLevel) < 0.002) nextLevel = targetLevel;

      let nextX = offsetX[index] + (targetX - offsetX[index]) * alpha;
      let nextY = offsetY[index] + (targetY - offsetY[index]) * alpha;
      if (
        Math.abs(targetX - nextX) < 0.02 &&
        Math.abs(targetY - nextY) < 0.02
      ) {
        nextX = targetX;
        nextY = targetY;
      }

      level[index] = nextLevel;
      offsetX[index] = nextX;
      offsetY[index] = nextY;
      bin[index] = clamp(Math.round(nextLevel * (LEVELS - 1)), 0, LEVELS - 1);

      if (
        nextLevel !== targetLevel ||
        nextX !== targetX ||
        nextY !== targetY
      ) {
        moving = true;
      }

      if (nextLevel > 0 || nextX !== 0 || nextY !== 0) {
        anyActive = true;
        const centerX = x + nextX;
        const centerY = y + nextY;
        if (centerX < activeMinX) activeMinX = centerX;
        if (centerX > activeMaxX) activeMaxX = centerX;
        if (centerY < activeMinY) activeMinY = centerY;
        if (centerY > activeMaxY) activeMaxY = centerY;
      }
    }

    const currentBounds: Bounds | null = anyActive
      ? {
          left: Math.floor(activeMinX - drawPadding),
          top: Math.floor(activeMinY - drawPadding),
          right: Math.ceil(activeMaxX + drawPadding),
          bottom: Math.ceil(activeMaxY + drawPadding),
        }
      : null;

    if (previousBounds !== null || currentBounds !== null) {
      const left = Math.max(
        0,
        Math.min(
          previousBounds?.left ?? Infinity,
          currentBounds?.left ?? Infinity
        )
      );
      const top = Math.max(
        0,
        Math.min(
          previousBounds?.top ?? Infinity,
          currentBounds?.top ?? Infinity
        )
      );
      const right = Math.min(
        width,
        Math.max(
          previousBounds?.right ?? -Infinity,
          currentBounds?.right ?? -Infinity
        )
      );
      const bottom = Math.min(
        height,
        Math.max(
          previousBounds?.bottom ?? -Infinity,
          currentBounds?.bottom ?? -Infinity
        )
      );
      if (right > left && bottom > top) drawRegion(left, top, right, bottom);
    }
    previousBounds = currentBounds;

    if (trail.length === 0 && !moving) lastFrameTime = 0;
    return moving;
  }

  return {
    canvasLeft: layout.canvasLeft,
    canvasTop: layout.canvasTop,
    canvasWidth: width,
    canvasHeight: height,
    paintRest,
    updateColors,
    step,
  };
}
