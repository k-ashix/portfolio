import { useEffect, useMemo, useState } from "react";
import type { DeviceMetrics, DevicePerformanceTier } from "../types";

export interface DeviceMetricsInput {
  dpr?: number;
  pixelDensity?: number;
  screenWidth?: number;
  screenHeight?: number;
  hardwareConcurrency?: number;
  deviceMemory?: number;
  requestedSteps?: number;
  requestedBlur?: number;
}

/**
 * Reference baseline header dimensions (`393 × 59` mobile baseline; `~100px` with safe area).
 */
export const REFERENCE_HEADER_WIDTH = 393;
export const REFERENCE_HEADER_HEIGHT = 59;

/**
 * Pure calculation that detects screen resolution (`screenWidth × screenHeight`) and pixel density (`dpr`),
 * plus optional CPU/memory hints, to dynamically adjust the number of mask layers and blur intensities
 * for low-end versus high-density displays:
 * - Low-end / low-density displays: `2` mask layers, `12px` base blur intensity (`0.85x` intensity scale)
 * - Medium / standard displays: `3` mask layers, `14px` base blur intensity (`1.0x` intensity scale)
 * - High-density displays: `4` mask layers, `16px` base blur intensity (`1.15x` intensity scale)
 * - Also provides `deviceEdgeBlurBoost` (`1.25–1.35x`) so real device starting edges have stronger blur than
 *   in-screen container edges, and `outerHalfBlurBoost` (`1.35x`) so the outer 50% of any header/edge has
 *   stronger blur than its inner 50%.
 */
export function computeDeviceMetrics(
  input: DeviceMetricsInput = {}
): DeviceMetrics {
  const rawDpr =
    input.pixelDensity ??
    input.dpr ??
    (typeof window !== "undefined" && Number.isFinite(window.devicePixelRatio)
      ? window.devicePixelRatio
      : 1);
  const dpr = Math.max(1, Math.min(4, Math.round(rawDpr * 100) / 100));

  const screenWidth =
    input.screenWidth ??
    (typeof window !== "undefined" && window.innerWidth > 0
      ? window.innerWidth
      : REFERENCE_HEADER_WIDTH);
  const screenHeight =
    input.screenHeight ??
    (typeof window !== "undefined" && window.innerHeight > 0
      ? window.innerHeight
      : 852);

  const totalPixels = Math.max(1, Math.round(screenWidth * screenHeight));

  const cores =
    input.hardwareConcurrency ??
    (typeof navigator !== "undefined"
      ? navigator.hardwareConcurrency
      : undefined);
  const memory =
    input.deviceMemory ??
    (typeof navigator !== "undefined"
      ? (navigator as unknown as { deviceMemory?: number }).deviceMemory
      : undefined);

  const isSmallScreen = screenWidth < 640;
  const isHighDpi = dpr >= 2;
  const isLowHardware =
    (cores !== undefined && cores <= 2) ||
    (memory !== undefined && memory <= 2);

  let tier: DevicePerformanceTier;
  let adaptiveMaskLayers: number;
  let baseBlurIntensity: number;
  let intensityScale: number;
  let deviceEdgeBlurBoost: number;

  if (isLowHardware || (isSmallScreen && !isHighDpi)) {
    tier = "low";
    adaptiveMaskLayers = 2;
    baseBlurIntensity = 12;
    intensityScale = 0.85;
    deviceEdgeBlurBoost = 1.25;
  } else if (isSmallScreen && isHighDpi) {
    tier = "medium";
    adaptiveMaskLayers = 3;
    baseBlurIntensity = 14;
    intensityScale = 1.0;
    deviceEdgeBlurBoost = 1.3;
  } else if (isHighDpi && screenWidth >= 1024) {
    tier = "high";
    adaptiveMaskLayers = 4;
    baseBlurIntensity = 16;
    intensityScale = 1.15;
    deviceEdgeBlurBoost = 1.35;
  } else if (screenWidth >= 768) {
    tier = "high";
    adaptiveMaskLayers = 3;
    baseBlurIntensity = 15;
    intensityScale = 1.05;
    deviceEdgeBlurBoost = 1.3;
  } else {
    tier = "medium";
    adaptiveMaskLayers = 3;
    baseBlurIntensity = 14;
    intensityScale = 1.0;
    deviceEdgeBlurBoost = 1.28;
  }

  const maskLayers =
    input.requestedSteps !== undefined && Number.isFinite(input.requestedSteps)
      ? tier === "low"
        ? Math.max(1, Math.min(Math.round(input.requestedSteps), 2))
        : tier === "medium"
          ? Math.max(1, Math.min(Math.round(input.requestedSteps), 3))
          : Math.max(1, Math.min(Math.round(input.requestedSteps), 12))
      : adaptiveMaskLayers;

  const blurIntensity =
    input.requestedBlur !== undefined && Number.isFinite(input.requestedBlur)
      ? input.requestedBlur <= 0
        ? 0
        : Math.round(input.requestedBlur * intensityScale * 100) / 100
      : baseBlurIntensity;

  const responsiveHeaderHeight =
    screenWidth < 640
      ? REFERENCE_HEADER_HEIGHT // 59px on mobile (~393px baseline)
      : screenWidth < 1024
        ? 68 // 68px on tablet
        : 76; // 76px on desktop

  return {
    dpr,
    pixelDensity: dpr,
    screenWidth,
    screenHeight,
    totalPixels,
    isSmallScreen,
    isHighDpi,
    isLowEnd: tier === "low",
    tier,
    maskLayers,
    steps: maskLayers,
    blurIntensity,
    intensityScale,
    deviceEdgeBlurBoost,
    outerHalfBlurBoost: 1.35,
    responsiveHeaderHeight,
  };
}

/**
 * Custom React hook `useDeviceMetrics` that detects screen resolution (`window.innerWidth × window.innerHeight`)
 * and pixel density (`window.devicePixelRatio`) to dynamically adjust the number of mask layers and blur
 * intensities for low-end versus high-density displays.
 */
export function useDeviceMetrics(
  options: DeviceMetricsInput = {}
): DeviceMetrics {
  const [viewportState, setViewportState] = useState<{
    dpr: number;
    width: number;
    height: number;
  }>(() => ({
    dpr:
      options.pixelDensity ??
      options.dpr ??
      (typeof window !== "undefined" && Number.isFinite(window.devicePixelRatio)
        ? window.devicePixelRatio
        : 1),
    width:
      options.screenWidth ??
      (typeof window !== "undefined" && window.innerWidth > 0
        ? window.innerWidth
        : REFERENCE_HEADER_WIDTH),
    height:
      options.screenHeight ??
      (typeof window !== "undefined" && window.innerHeight > 0
        ? window.innerHeight
        : 852),
  }));

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      ((options.dpr !== undefined || options.pixelDensity !== undefined) &&
        options.screenWidth !== undefined &&
        options.screenHeight !== undefined)
    ) {
      return;
    }

    const handleUpdate = () => {
      const nextDpr = Number.isFinite(window.devicePixelRatio)
        ? window.devicePixelRatio
        : 1;
      const nextWidth =
        window.innerWidth > 0 ? window.innerWidth : REFERENCE_HEADER_WIDTH;
      const nextHeight = window.innerHeight > 0 ? window.innerHeight : 852;

      setViewportState((prev) => {
        if (
          prev.dpr === nextDpr &&
          prev.width === nextWidth &&
          prev.height === nextHeight
        ) {
          return prev;
        }
        return { dpr: nextDpr, width: nextWidth, height: nextHeight };
      });
    };

    window.addEventListener("resize", handleUpdate, { passive: true });
    let mediaQuery: MediaQueryList | null = null;
    if (typeof window.matchMedia === "function") {
      try {
        mediaQuery = window.matchMedia(
          `(resolution: ${window.devicePixelRatio || 1}dppx)`
        );
        mediaQuery.addEventListener?.("change", handleUpdate);
      } catch {
        // Ignore matchMedia errors in non-standard environments
      }
    }

    return () => {
      window.removeEventListener("resize", handleUpdate);
      mediaQuery?.removeEventListener?.("change", handleUpdate);
    };
  }, [
    options.dpr,
    options.pixelDensity,
    options.screenWidth,
    options.screenHeight,
  ]);

  return useMemo(
    () =>
      computeDeviceMetrics({
        dpr: options.pixelDensity ?? options.dpr ?? viewportState.dpr,
        screenWidth: options.screenWidth ?? viewportState.width,
        screenHeight: options.screenHeight ?? viewportState.height,
        hardwareConcurrency: options.hardwareConcurrency,
        deviceMemory: options.deviceMemory,
        requestedSteps: options.requestedSteps,
        requestedBlur: options.requestedBlur,
      }),
    [
      options.dpr,
      options.pixelDensity,
      options.screenWidth,
      options.screenHeight,
      options.hardwareConcurrency,
      options.deviceMemory,
      options.requestedSteps,
      options.requestedBlur,
      viewportState.dpr,
      viewportState.width,
      viewportState.height,
    ]
  );
}
