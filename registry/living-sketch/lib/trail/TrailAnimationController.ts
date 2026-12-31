import * as THREE from "three";
import {
  ComputedTrailPath,
  TrailPathSample,
  VISIBLE_TRAIL_WINDOW_UNITS,
  getActiveRevealRatio,
  sampleTrailAtArcLength,
} from "./trailPath";

export interface TrailAnimationState {
  progress: number;
  revealRatio: number;
  activeArcLength: number;
  /** Start arc-length of the active load-on-demand sliding window */
  windowStartArcLength: number;
  /** Maximum world-unit span of the active sliding window */
  windowArcLength: number;
  totalLength: number;
  tipSample: TrailPathSample;
  /** Upper exclusive index in `path.samples` revealed prior to `tipSample` */
  revealedStaticCount: number;
  /** Active sliding-window samples loaded on demand for rendering (`<= ~420` samples) */
  revealedSamples: TrailPathSample[];
  baseStrokeWidth: number;
  grainIntensity: number;
}

export class TrailAnimationController {
  private path: ComputedTrailPath;
  private windowArcLength: number;
  private loadedChunkStartIdx = -1;
  private loadedChunkEndIdx = -1;
  private loadedChunkSlice: TrailPathSample[] = [];

  constructor(
    path: ComputedTrailPath,
    windowArcLength = VISIBLE_TRAIL_WINDOW_UNITS
  ) {
    this.path = path;
    this.windowArcLength = Math.max(1.5, windowArcLength);
  }

  public setPath(path: ComputedTrailPath): void {
    this.path = path;
    this.loadedChunkStartIdx = -1;
    this.loadedChunkEndIdx = -1;
    this.loadedChunkSlice = [];
  }

  public getPath(): ComputedTrailPath {
    return this.path;
  }

  public setWindowArcLength(windowArcLength: number): void {
    this.windowArcLength = Math.max(1.5, windowArcLength);
    this.loadedChunkStartIdx = -1;
    this.loadedChunkEndIdx = -1;
    this.loadedChunkSlice = [];
  }

  public getWindowArcLength(): number {
    return this.windowArcLength;
  }

  /**
   * Computes the deterministic trail state for a given shared progress in [0, 1]
   * using Load-on-Demand Sliding-Window Streaming:
   * - Instead of keeping and rendering all ~7,300 samples across the 90-second path,
   *   loads upcoming segments in chunks on demand as `activeArcLength` advances,
   *   and slices only the visible `[windowStartArcLength, activeArcLength]` window
   *   (~420 samples max) for the GPU vertex buffer and character route evaluation.
   */
  public evaluate(progress: number): TrailAnimationState {
    const clampedProgress = THREE.MathUtils.clamp(progress, 0, 1);
    const revealRatio = getActiveRevealRatio(
      clampedProgress,
      this.path.baseRevealRatio
    );
    const activeArcLength = revealRatio * this.path.totalLength;
    const windowStartArcLength = Math.max(
      0,
      activeArcLength - this.windowArcLength
    );
    const tipSample = sampleTrailAtArcLength(this.path, activeArcLength);

    const thresholdArc = activeArcLength - 0.006;
    const samples = this.path.samples;

    // 1. Binary search upper bound (`revealedStaticCount`) in O(log N)
    let low = 0;
    let high = samples.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (samples[mid].arcLength < thresholdArc) {
        low = mid + 1;
      } else {
        high = mid;
      }
    }
    const revealedStaticCount = low;

    // 2. Binary search lower bound (`windowStartIdx`) for Load-on-Demand sliding window in O(log N)
    let wLow = 0;
    let wHigh = revealedStaticCount;
    while (wLow < wHigh) {
      const mid = (wLow + wHigh) >> 1;
      if (samples[mid].arcLength < windowStartArcLength) {
        wLow = mid + 1;
      } else {
        wHigh = mid;
      }
    }
    const windowStartIdx = Math.max(0, wLow - 1);

    // 3. Load-on-Demand chunk paging: only load/refresh the active chunk when advancing beyond cached bounds
    const chunkMargin = 64;
    if (
      this.loadedChunkStartIdx < 0 ||
      windowStartIdx < this.loadedChunkStartIdx ||
      revealedStaticCount > this.loadedChunkEndIdx
    ) {
      this.loadedChunkStartIdx = Math.max(0, windowStartIdx - 16);
      this.loadedChunkEndIdx = Math.min(
        samples.length,
        revealedStaticCount + chunkMargin
      );
      this.loadedChunkSlice = samples.slice(
        this.loadedChunkStartIdx,
        this.loadedChunkEndIdx
      );
    }

    const localStart = windowStartIdx - this.loadedChunkStartIdx;
    const localEnd = revealedStaticCount - this.loadedChunkStartIdx;
    const revealedSamples = this.loadedChunkSlice.slice(localStart, localEnd);
    revealedSamples.push(tipSample);

    return {
      progress: clampedProgress,
      revealRatio,
      activeArcLength,
      windowStartArcLength,
      windowArcLength: this.windowArcLength,
      totalLength: this.path.totalLength,
      tipSample,
      revealedStaticCount,
      revealedSamples,
      baseStrokeWidth: this.path.baseStrokeWidth,
      grainIntensity: this.path.grainIntensity,
    };
  }
}
