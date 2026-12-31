import {
  buildProgressiveBlurLayers,
  clampIntensity,
  clampLayerCount,
  defaultBlurEasing,
  defaultBlurIntensity,
  defaultBlurLayers,
  defaultBlurSmoothing,
} from "../styles/progressiveBlurStyles";
import type {
  BlurDirection,
  BlurLayerPerformanceSample,
  BlurSmoothingCurve,
} from "../types";

const frameBudget60FpsMs = 16.67;

function nowMs(): number {
  if (
    typeof performance !== "undefined" &&
    typeof performance.now === "function"
  ) {
    return performance.now();
  }
  return Date.now();
}

function roundToThree(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/**
 * Benchmarks the layer computation and estimated GPU backdrop-filter compositing cost
 * using `performance.now()` so developers can optimize the `layers` prop count.
 */
export function measureBlurLayerRenderCost(options: {
  direction?: BlurDirection;
  intensity?: number;
  layers?: number;
  smoothing?: BlurSmoothingCurve;
  blurEasing?: string;
  measuredCommitDeltaMs?: number;
}): BlurLayerPerformanceSample {
  const {
    direction = "top",
    intensity = defaultBlurIntensity,
    layers = defaultBlurLayers,
    smoothing = defaultBlurSmoothing,
    blurEasing = defaultBlurEasing,
    measuredCommitDeltaMs,
  } = options;

  const normalizedLayers = clampLayerCount(layers);
  const normalizedIntensity = clampIntensity(intensity);

  const iterations = 25;
  const startCompute = nowMs();
  for (let i = 0; i < iterations; i += 1) {
    buildProgressiveBlurLayers(
      direction,
      normalizedIntensity,
      normalizedLayers,
      {
        smoothing,
        blurEasing,
      }
    );
  }
  const endCompute = nowMs();
  const singleComputeMs = Math.max(
    0.002,
    (endCompute - startCompute) / iterations
  );

  const startBase = nowMs();
  for (let i = 0; i < iterations; i += 1) {
    buildProgressiveBlurLayers(direction, normalizedIntensity, 2, {
      smoothing,
      blurEasing,
    });
  }
  const endBase = nowMs();
  const baseComputeMs = Math.max(0.001, (endBase - startBase) / iterations);

  const gpuPassCostPerLayerMs =
    normalizedIntensity <= 0 ? 0 : 0.14 + (normalizedIntensity / 64) * 0.11;

  const estimatedCompositingMs = normalizedLayers * gpuPassCostPerLayerMs;
  const frameCommitMs = roundToThree(
    measuredCommitDeltaMs !== undefined && measuredCommitDeltaMs > 0
      ? Math.min(
          measuredCommitDeltaMs,
          singleComputeMs + estimatedCompositingMs * 1.35
        )
      : singleComputeMs + estimatedCompositingMs
  );

  const additionalLayers = Math.max(1, normalizedLayers - 2);
  const marginalComputeDelta = Math.max(0.001, singleComputeMs - baseComputeMs);
  const costPerLayerMs = roundToThree(
    marginalComputeDelta / additionalLayers + gpuPassCostPerLayerMs
  );

  const frameBudgetPercent = Math.min(
    100,
    Math.round((frameCommitMs / frameBudget60FpsMs) * 1000) / 10
  );

  const recommendation: "optimal" | "moderate" | "heavy" =
    normalizedLayers <= 7 && frameBudgetPercent <= 14
      ? "optimal"
      : normalizedLayers <= 9 && frameBudgetPercent <= 22
        ? "moderate"
        : "heavy";

  return {
    layers: normalizedLayers,
    intensity: normalizedIntensity,
    smoothing,
    layerComputeMs: roundToThree(singleComputeMs),
    frameCommitMs,
    costPerLayerMs,
    frameBudgetPercent,
    recommendation,
  };
}

/**
 * Formats a concise developer log line detailing the frame-time cost of rendering
 * the configured progressive blur layers.
 */
export function formatBlurPerformanceLog(
  sample: BlurLayerPerformanceSample
): string {
  return `[ProgressiveBlur Perf] layers=${sample.layers} (${sample.smoothing}) | intensity=${sample.intensity}px | compute=${sample.layerComputeMs.toFixed(3)}ms | frameCost=${sample.frameCommitMs.toFixed(2)}ms (+${sample.costPerLayerMs.toFixed(2)}ms/layer, ${sample.frameBudgetPercent}% of 60fps budget) [${sample.recommendation}]`;
}
