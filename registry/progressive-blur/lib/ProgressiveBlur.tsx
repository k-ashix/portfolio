import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import {
  getThemeTokens,
  useSafeAreaInsets,
  useTheme,
} from "@/registry/ui-controls";
import {
  buildDitherNoiseLayerStyle,
  buildProgressiveBlurLayers,
  clampBlurFeather,
  clampBlurOffset,
  clampIntensity,
  defaultBlurEasing,
  defaultBlurFeather,
  defaultBlurSmoothing,
  defaultBlurTransitionMs,
  isVerticalDirection,
  resolveAdaptiveLayerCount,
  resolveEdgeZoneBlurProfile,
  resolveProgressiveBlurContainerStyle,
} from "./styles/progressiveBlurStyles";
import type {
  BlurDirection,
  BlurPlacement,
  ProgressiveBlurProps,
  ProgressiveBlurVariantProps,
} from "./types";
import {
  formatBlurPerformanceLog,
  measureBlurLayerRenderCost,
} from "./utils/performanceMonitor";
import { resolvePlatformBlurStrategy } from "./utils/platformBlurResolver";
import { useDeviceMetrics } from "./utils/useDeviceMetrics";

const CARDINAL_DIRECTIONS = new Set<string>(["top", "bottom", "left", "right"]);

function isCardinalDirection(value?: string): value is BlurDirection {
  return value !== undefined && CARDINAL_DIRECTIONS.has(value);
}

/**
 * Reusable ProgressiveBlur component (`<ProgressiveBlur position="top" | "bottom" | "left" | "right" />`).
 * - Uses `useDeviceMetrics` to detect screen resolution and pixel density, dynamically adjusting
 *   both the number of mask layers (`2` on low-end, `3` on medium, `4` on high-density displays)
 *   and blur intensities (`12px` on low-end, `14px` on medium, `16px` on high-density displays).
 * - Concentrates stronger blur in the starting/outer 50% of any blur region (e.g., top 50px of a 100px
 *   safe-area header) compared to the inner 50%, and gives real device starting edges (`header`/`bottom`)
 *   stronger blur than in-screen container edges (`edge`).
 * - Pure CSS compositing with transparent backgrounds (no fill, no tint, no blend modes),
 *   `pointer-events: none` on all layers, `will-change: transform`, `transform: translateZ(0)`, and `React.memo`.
 */
const ProgressiveBlurBase: React.FC<ProgressiveBlurProps> = ({
  direction,
  placement,
  position,
  cssPosition,
  blur,
  intensity,
  feather = defaultBlurFeather,
  layers,
  stops,
  smoothing,
  easing,
  blurEasing = defaultBlurEasing,
  blurTransitionDurationMs = defaultBlurTransitionMs,
  size,
  transitionSize,
  height,
  width,
  targetRef,
  targetSize,
  blurOffset,
  edgeOffset,
  pointerEvents = "none",
  iosBlurStrategy = "native",
  platformEnvOverride,
  lazy = true,
  safeArea,
  safeAreaInsets,
  zIndex = 20,
  theme: propTheme,
  noise,
  ditherNoise,
  adaptForLowEndDevices = false,
  enablePerformanceMonitor = false,
  onPerformanceSample,
  className,
  style,
  testId,
  testID,
}) => {
  const renderStartMs =
    typeof performance !== "undefined" && typeof performance.now === "function"
      ? performance.now()
      : 0;

  const effectiveDirection: BlurDirection = isCardinalDirection(direction)
    ? direction
    : isCardinalDirection(position)
      ? position
      : "top";

  const effectivePlacement: BlurPlacement =
    placement ??
    (isCardinalDirection(position) && direction === undefined
      ? position === "top"
        ? "header"
        : position === "bottom"
          ? "bottom"
          : "edge"
      : "edge");

  const effectiveCssPosition: "absolute" | "fixed" | "sticky" =
    cssPosition ??
    (!isCardinalDirection(position) && position !== undefined
      ? position
      : effectivePlacement === "header" || effectivePlacement === "bottom"
        ? "fixed"
        : "absolute");

  // Detect screen resolution and pixel density via `useDeviceMetrics`
  const explicitBlurArg = blur !== undefined ? blur : intensity;
  const deviceMetrics = useDeviceMetrics({
    requestedSteps: layers,
    requestedBlur: explicitBlurArg,
  });

  // Resolve base blur intensity: if caller explicitly passed 0, disable; if caller passed explicit blur/intensity,
  // use it; otherwise use adaptive `deviceMetrics.blurIntensity` (boosted on real device starting edges).
  const isRealDeviceEdge =
    effectivePlacement === "header" || effectivePlacement === "bottom";

  const rawBlurIntensity =
    explicitBlurArg !== undefined
      ? explicitBlurArg
      : isRealDeviceEdge
        ? Math.round(
            deviceMetrics.blurIntensity *
              deviceMetrics.deviceEdgeBlurBoost *
              100
          ) / 100
        : deviceMetrics.blurIntensity;

  const rootRef = useRef<HTMLDivElement | null>(null);
  const contextInsets = useSafeAreaInsets();
  const { theme: contextTheme } = useTheme(propTheme);
  const [domTheme, setDomTheme] = useState<"light" | "dark" | undefined>(() => {
    if (typeof document !== "undefined" && document.documentElement) {
      if (
        document.documentElement.classList.contains("dark") ||
        document.documentElement.getAttribute("data-theme") === "dark"
      ) {
        return "dark";
      }
    }
    return undefined;
  });

  useEffect(() => {
    if (
      propTheme !== undefined ||
      typeof document === "undefined" ||
      typeof MutationObserver === "undefined"
    ) {
      return;
    }
    const rootEl = document.documentElement;
    const syncDomTheme = () => {
      const isDarkDom =
        rootEl.classList.contains("dark") ||
        rootEl.getAttribute("data-theme") === "dark";
      setDomTheme(isDarkDom ? "dark" : "light");
    };
    syncDomTheme();
    const observer = new MutationObserver(syncDomTheme);
    observer.observe(rootEl, {
      attributes: true,
      attributeFilter: ["class", "data-theme"],
    });
    return () => observer.disconnect();
  }, [propTheme]);

  const effectiveThemeMode: "light" | "dark" =
    propTheme ?? domTheme ?? contextTheme ?? "light";
  const themeTokens = useMemo(
    () => getThemeTokens(effectiveThemeMode),
    [effectiveThemeMode]
  );

  const [observedTargetSpan, setObservedTargetSpan] = useState<
    number | undefined
  >(undefined);

  const [isInView, setIsInView] = useState<boolean>(() => {
    if (
      !lazy ||
      typeof window === "undefined" ||
      typeof IntersectionObserver === "undefined"
    ) {
      return true;
    }
    return effectiveCssPosition === "fixed" || effectivePlacement === "header";
  });

  const [isSmoothMounted] = useState<boolean>(true);

  const onPerfSampleRef = useRef(onPerformanceSample);
  onPerfSampleRef.current = onPerformanceSample;

  const activeSmoothing = smoothing ?? easing ?? defaultBlurSmoothing;
  const vertical = isVerticalDirection(effectiveDirection);

  useEffect(() => {
    if (!lazy || isInView) {
      return;
    }
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setIsInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsInView(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: "160px 0px 160px 0px", threshold: 0.01 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, [lazy, isInView]);

  // Measure real header/container height when `targetRef` is provided
  useEffect(() => {
    const el = targetRef?.current;
    if (!el) {
      setObservedTargetSpan(undefined);
      return;
    }

    const measureElement = () => {
      const rect = el.getBoundingClientRect();
      const nextSpan = Math.round(vertical ? rect.height : rect.width);
      if (nextSpan > 0) {
        setObservedTargetSpan((prev) => (prev === nextSpan ? prev : nextSpan));
      }
    };

    measureElement();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(() => {
        measureElement();
      });
      observer.observe(el);
      return () => {
        observer.disconnect();
      };
    }
  }, [targetRef, vertical]);

  const effectiveTargetSize =
    targetSize ??
    observedTargetSpan ??
    (effectivePlacement === "header" &&
    height === undefined &&
    size === undefined &&
    transitionSize === undefined
      ? 64
      : undefined);

  const mergedInsets = useMemo(
    () => ({
      top: safeAreaInsets?.top ?? contextInsets.top,
      bottom: safeAreaInsets?.bottom ?? contextInsets.bottom,
      left: safeAreaInsets?.left ?? contextInsets.left,
      right: safeAreaInsets?.right ?? contextInsets.right,
    }),
    [
      safeAreaInsets?.top,
      safeAreaInsets?.bottom,
      safeAreaInsets?.left,
      safeAreaInsets?.right,
      contextInsets.top,
      contextInsets.bottom,
      contextInsets.left,
      contextInsets.right,
    ]
  );

  const normalizedIntensity = clampIntensity(rawBlurIntensity);
  const normalizedFeather = clampBlurFeather(feather);

  const normalizedLayers =
    layers !== undefined
      ? adaptForLowEndDevices
        ? resolveAdaptiveLayerCount(layers, true)
        : Math.max(1, Math.min(12, Math.round(layers)))
      : deviceMetrics.maskLayers;

  const normalizedBlurOffset =
    blurOffset !== undefined ? clampBlurOffset(blurOffset) : undefined;

  // Compute outer-50% vs inner-50% blur distribution profile (e.g., for a 68px safe-area header,
  // top 34px gets concentrated outerHalfBlurPx while bottom 34px gets gentler innerHalfBlurPx)
  const edgeZoneProfile = useMemo(
    () =>
      resolveEdgeZoneBlurProfile({
        placement: effectivePlacement,
        baseBlurIntensity: normalizedIntensity,
        totalSpanPx:
          typeof height === "number"
            ? height
            : typeof size === "number"
              ? size
              : (effectiveTargetSize ?? 64) + (normalizedBlurOffset ?? 4),
        deviceEdgeBlurBoost: deviceMetrics.deviceEdgeBlurBoost,
        outerHalfBlurBoost: deviceMetrics.outerHalfBlurBoost,
      }),
    [
      effectivePlacement,
      normalizedIntensity,
      height,
      size,
      effectiveTargetSize,
      normalizedBlurOffset,
      deviceMetrics.deviceEdgeBlurBoost,
      deviceMetrics.outerHalfBlurBoost,
    ]
  );

  const effectiveNoiseProp = noise !== undefined ? noise : ditherNoise;
  const resolvedDitherConfig = useMemo(() => {
    if (effectiveNoiseProp === false) {
      return { enabled: false, opacity: 0, baseFrequency: 0.85, numOctaves: 3 };
    }
    if (typeof effectiveNoiseProp === "object" && effectiveNoiseProp !== null) {
      return {
        enabled: effectiveNoiseProp.enabled ?? true,
        opacity:
          effectiveNoiseProp.opacity ??
          themeTokens.progressiveBlurGlass.subtleNoiseOpacity ??
          0.035,
        baseFrequency: effectiveNoiseProp.baseFrequency ?? 0.85,
        numOctaves: effectiveNoiseProp.numOctaves ?? 3,
      };
    }
    if (effectiveNoiseProp === true) {
      return {
        enabled: true,
        opacity: themeTokens.progressiveBlurGlass.subtleNoiseOpacity ?? 0.035,
        baseFrequency: 0.85,
        numOctaves: 3,
      };
    }
    return {
      enabled: themeTokens.progressiveBlurGlass.enableSubtleNoise,
      opacity: themeTokens.progressiveBlurGlass.subtleNoiseOpacity ?? 0.035,
      baseFrequency: 0.85,
      numOctaves: 3,
    };
  }, [effectiveNoiseProp, themeTokens.progressiveBlurGlass]);

  const platformResolution = useMemo(
    () =>
      resolvePlatformBlurStrategy({
        direction: effectiveDirection,
        intensity: normalizedIntensity,
        iosBlurStrategy,
        pointerEvents,
        env: platformEnvOverride,
      }),
    [
      effectiveDirection,
      normalizedIntensity,
      iosBlurStrategy,
      pointerEvents,
      platformEnvOverride,
    ]
  );

  const layerSpecs = useMemo(
    () =>
      isInView && !platformResolution.shouldDisableCustomBlur
        ? buildProgressiveBlurLayers(
            effectiveDirection,
            normalizedIntensity,
            normalizedLayers,
            {
              smoothing: activeSmoothing,
              feather: normalizedFeather,
              blurEasing,
              blurTransitionDurationMs,
              pointerEvents,
              stops,
              outerHalfBlurBoost: deviceMetrics.outerHalfBlurBoost,
            }
          )
        : [],
    [
      isInView,
      platformResolution.shouldDisableCustomBlur,
      effectiveDirection,
      normalizedIntensity,
      normalizedLayers,
      activeSmoothing,
      normalizedFeather,
      blurEasing,
      blurTransitionDurationMs,
      pointerEvents,
      stops,
      deviceMetrics.outerHalfBlurBoost,
    ]
  );

  const ditherLayerStyle = useMemo(
    () =>
      isInView &&
      resolvedDitherConfig.enabled &&
      resolvedDitherConfig.opacity > 0
        ? buildDitherNoiseLayerStyle({
            direction: effectiveDirection,
            feather: normalizedFeather,
            smoothing: activeSmoothing,
            opacity: resolvedDitherConfig.opacity,
            baseFrequency: resolvedDitherConfig.baseFrequency,
            numOctaves: resolvedDitherConfig.numOctaves,
            zIndex: normalizedLayers + 2,
            pointerEvents,
            stops,
          })
        : null,
    [
      isInView,
      resolvedDitherConfig.enabled,
      resolvedDitherConfig.opacity,
      resolvedDitherConfig.baseFrequency,
      resolvedDitherConfig.numOctaves,
      effectiveDirection,
      normalizedFeather,
      activeSmoothing,
      normalizedLayers,
      pointerEvents,
      stops,
    ]
  );

  const containerStyle = useMemo(
    () =>
      resolveProgressiveBlurContainerStyle({
        direction: effectiveDirection,
        placement: effectivePlacement,
        size,
        transitionSize,
        width,
        height,
        targetSize: effectiveTargetSize,
        blurOffset: normalizedBlurOffset,
        edgeOffset,
        pointerEvents,
        blurEasing,
        blurTransitionDurationMs,
        safeArea,
        insets: mergedInsets,
        position: effectiveCssPosition,
        zIndex,
        isMounted: isSmoothMounted,
        style,
      }),
    [
      effectiveDirection,
      effectivePlacement,
      size,
      transitionSize,
      width,
      height,
      effectiveTargetSize,
      normalizedBlurOffset,
      edgeOffset,
      pointerEvents,
      blurEasing,
      blurTransitionDurationMs,
      safeArea,
      mergedInsets,
      effectiveCssPosition,
      zIndex,
      isSmoothMounted,
      style,
    ]
  );

  useEffect(() => {
    if (!isInView || (!enablePerformanceMonitor && !onPerfSampleRef.current)) {
      return;
    }

    const commitEndMs =
      typeof performance !== "undefined" &&
      typeof performance.now === "function"
        ? performance.now()
        : 0;
    const commitDelta = Math.max(0.01, commitEndMs - renderStartMs);

    const sample = measureBlurLayerRenderCost({
      direction: effectiveDirection,
      intensity: normalizedIntensity,
      layers: platformResolution.shouldDisableCustomBlur ? 1 : normalizedLayers,
      smoothing: activeSmoothing,
      blurEasing,
      measuredCommitDeltaMs: commitDelta,
    });

    onPerfSampleRef.current?.(sample);

    if (enablePerformanceMonitor) {
      console.info(formatBlurPerformanceLog(sample));
    }
  }, [
    isInView,
    effectiveDirection,
    normalizedIntensity,
    normalizedLayers,
    platformResolution.shouldDisableCustomBlur,
    activeSmoothing,
    blurEasing,
    enablePerformanceMonitor,
  ]);

  const resolvedTestId =
    testId ??
    testID ??
    `progressive-blur-${effectivePlacement}-${effectiveDirection}`;

  if (normalizedIntensity <= 0) {
    return null;
  }

  if (
    platformResolution.shouldDisableCustomBlur &&
    !platformResolution.shouldUseNativeIosFallback
  ) {
    return null;
  }

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      data-testid={resolvedTestId}
      data-direction={effectiveDirection}
      data-position={effectiveDirection}
      data-placement={effectivePlacement}
      data-theme={effectiveThemeMode}
      data-blur={normalizedIntensity}
      data-intensity={normalizedIntensity}
      data-outer-half-blur={edgeZoneProfile.outerHalfBlurPx}
      data-inner-half-blur={edgeZoneProfile.innerHalfBlurPx}
      data-outer-half-span={edgeZoneProfile.outerHalfSpanPx}
      data-inner-half-span={edgeZoneProfile.innerHalfSpanPx}
      data-real-device-edge={
        edgeZoneProfile.isRealDeviceEdge ? "true" : "false"
      }
      data-feather={normalizedFeather}
      data-layers={
        platformResolution.shouldUseNativeIosFallback ? 1 : normalizedLayers
      }
      data-adaptive-steps={deviceMetrics.maskLayers}
      data-device-tier={deviceMetrics.tier}
      data-dpi={deviceMetrics.dpr}
      data-smoothing={activeSmoothing}
      data-blur-easing={blurEasing}
      data-blur-offset={normalizedBlurOffset ?? 0}
      data-pointer-events={pointerEvents}
      data-noise={ditherLayerStyle ? "true" : "false"}
      data-dither-noise={ditherLayerStyle ? "true" : "false"}
      data-platform-ios={platformResolution.isIos ? "true" : "false"}
      data-ios-strategy={platformResolution.strategy}
      className={className}
      style={containerStyle}
    >
      {platformResolution.shouldUseNativeIosFallback &&
      platformResolution.nativeIosLayerStyle ? (
        <div
          data-testid={`${resolvedTestId}-native-ios-fallback`}
          data-ios-fallback="native"
          style={platformResolution.nativeIosLayerStyle}
        />
      ) : (
        layerSpecs.map((layer) => (
          <div
            key={layer.index}
            data-blur-layer={layer.index}
            data-blur-radius={layer.blurRadiusPx}
            data-blur-zone={layer.zone ?? "outer-50"}
            data-curve-factor={layer.curveFactor}
            data-opacity-threshold={layer.opacityThreshold}
            style={layer.style}
          />
        ))
      )}
      {ditherLayerStyle && (
        <div
          data-testid={`${resolvedTestId}-dither-noise`}
          data-blur-dither="svg-fractal-noise"
          data-dither-theme={effectiveThemeMode}
          style={ditherLayerStyle}
        />
      )}
    </div>
  );
};

export const ProgressiveBlur = memo(ProgressiveBlurBase);
ProgressiveBlur.displayName = "ProgressiveBlur";

function createProgressiveBlurVariant(
  defaultDirection: BlurDirection,
  defaultPlacement: BlurPlacement,
  displayName: string
): React.FC<ProgressiveBlurVariantProps> {
  const VariantComponent: React.FC<ProgressiveBlurVariantProps> = (props) => (
    <ProgressiveBlur
      direction={defaultDirection}
      placement={defaultPlacement}
      {...props}
    />
  );
  VariantComponent.displayName = displayName;
  return memo(VariantComponent);
}

export const HeaderProgressiveBlur = createProgressiveBlurVariant(
  "top",
  "header",
  "HeaderProgressiveBlur"
);

export const BottomProgressiveBlur = createProgressiveBlurVariant(
  "bottom",
  "bottom",
  "BottomProgressiveBlur"
);

export const TopEdgeProgressiveBlur = createProgressiveBlurVariant(
  "top",
  "edge",
  "TopEdgeProgressiveBlur"
);

export const BottomEdgeProgressiveBlur = createProgressiveBlurVariant(
  "bottom",
  "edge",
  "BottomEdgeProgressiveBlur"
);

export const LeftEdgeProgressiveBlur = createProgressiveBlurVariant(
  "left",
  "edge",
  "LeftEdgeProgressiveBlur"
);

export const RightEdgeProgressiveBlur = createProgressiveBlurVariant(
  "right",
  "edge",
  "RightEdgeProgressiveBlur"
);

export default ProgressiveBlur;
