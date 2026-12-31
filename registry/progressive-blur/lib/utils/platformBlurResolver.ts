import type { CSSProperties } from "react";
import type {
  BlurDirection,
  IosBlurStrategy,
  PlatformBlurResolution,
  PlatformDetectionEnv,
} from "../types";

const DIRECTION_TO_GRADIENT: Record<BlurDirection, string> = {
  top: "to top",
  bottom: "to bottom",
  left: "to left",
  right: "to right",
};

/**
 * Pure platform check that detects whether the current runtime is an iOS environment
 * (iPhone, iPad, iPod, iPadOS desktop-class Safari with touch points, or React Native iOS).
 */
export function detectIosPlatform(env?: PlatformDetectionEnv): boolean {
  if (env) {
    if (typeof env.forceIos === "boolean") {
      return env.forceIos;
    }
    if (env.osName && env.osName.toLowerCase() === "ios") {
      return true;
    }
    const ua = env.userAgent ?? "";
    const plat = env.platform ?? "";
    const touchPoints = env.maxTouchPoints ?? 0;

    const isIosUa = /iPad|iPhone|iPod/i.test(ua) && !/Windows Phone/i.test(ua);
    const isIosPlatform = /iPad|iPhone|iPod/i.test(plat);
    const isIpadOs =
      (plat === "MacIntel" || /Macintosh/i.test(ua)) && touchPoints > 1;

    return isIosUa || isIosPlatform || isIpadOs;
  }

  if (typeof navigator === "undefined") {
    return false;
  }

  const ua = navigator.userAgent || "";
  const plat = navigator.platform || "";
  const touchPoints = navigator.maxTouchPoints ?? 0;

  const isIosUa = /iPad|iPhone|iPod/i.test(ua) && !/Windows Phone/i.test(ua);
  const isIosPlatform = /iPad|iPhone|iPod/i.test(plat);
  const isIpadOs =
    (plat === "MacIntel" || /Macintosh/i.test(ua)) && touchPoints > 1;

  return isIosUa || isIosPlatform || isIpadOs;
}

export interface ResolvePlatformBlurOptions {
  direction?: BlurDirection;
  intensity?: number;
  iosBlurStrategy?: IosBlurStrategy;
  pointerEvents?: CSSProperties["pointerEvents"];
  env?: PlatformDetectionEnv;
}

/**
 * Builds the single-pass native iOS WebKit material blur fallback style when running on iOS.
 * Avoids multi-layer CSS/SVG mask stacking overhead on Mobile Safari / WKWebView while
 * maintaining smooth directional feathering and `pointerEvents: 'none'`.
 */
export function buildNativeIosBlurStyle(
  direction: BlurDirection = "top",
  intensity: number = 14,
  pointerEvents: CSSProperties["pointerEvents"] = "none"
): CSSProperties {
  const safeRadius = Math.max(
    0,
    Math.min(64, Math.round(intensity * 100) / 100)
  );
  const gradDir = DIRECTION_TO_GRADIENT[direction];
  const maskGradient = `linear-gradient(${gradDir}, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.5) 50%, rgba(0, 0, 0, 1) 100%)`;
  const nativeBackdrop = `blur(${safeRadius}px)`;

  return {
    position: "absolute",
    inset: 0,
    pointerEvents,
    userSelect: "none",
    backdropFilter: nativeBackdrop,
    WebkitBackdropFilter: nativeBackdrop,
    maskImage: maskGradient,
    WebkitMaskImage: maskGradient,
    backgroundColor: "transparent",
    boxShadow: "none",
    filter: "none",
    willChange: "transform",
    transform: "translateZ(0)",
    WebkitBackfaceVisibility: "hidden",
    backfaceVisibility: "hidden",
  };
}

/**
 * Resolves whether to disable custom multi-layer CSS/SVG progressive blur and use
 * the native iOS blur fallback based on platform detection and `iosBlurStrategy`.
 */
export function resolvePlatformBlurStrategy(
  options: ResolvePlatformBlurOptions = {}
): PlatformBlurResolution {
  const {
    direction = "top",
    intensity = 22,
    iosBlurStrategy = "native",
    pointerEvents = "none",
    env,
  } = options;

  const isIos = detectIosPlatform(env);

  if (!isIos || iosBlurStrategy === "custom") {
    return {
      isIos,
      strategy: iosBlurStrategy,
      shouldDisableCustomBlur: false,
      shouldUseNativeIosFallback: false,
      nativeIosLayerStyle: null,
    };
  }

  if (iosBlurStrategy === "disabled") {
    return {
      isIos: true,
      strategy: "disabled",
      shouldDisableCustomBlur: true,
      shouldUseNativeIosFallback: false,
      nativeIosLayerStyle: null,
    };
  }

  return {
    isIos: true,
    strategy: "native",
    shouldDisableCustomBlur: true,
    shouldUseNativeIosFallback: intensity > 0,
    nativeIosLayerStyle:
      intensity > 0
        ? buildNativeIosBlurStyle(direction, intensity, pointerEvents)
        : null,
  };
}
