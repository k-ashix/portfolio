import type { CSSProperties, RefObject } from "react";
import type { SafeAreaInsets } from "@/registry/ui-controls";

/**
 * Cardinal edge where the blur reaches its maximum intensity.
 */
export type BlurDirection = "top" | "bottom" | "left" | "right";

/**
 * Placement preset determining safe-area adaptation and default sizing.
 */
export type BlurPlacement = "header" | "bottom" | "edge";

/**
 * Smoothing / easing curve controlling how blur density and gradient mask stops
 * are distributed across the progressive blur layers (linear vs non-linear).
 * Defaults to `'smoothstep'` (the cleanest optical curve across all 6 options).
 */
export type BlurSmoothingCurve =
  | "smoothstep"
  | "exponential"
  | "linear"
  | "ease-in"
  | "ease-out"
  | "ease-in-out";

/**
 * Strategy when an iOS environment (iPhone / iPad / iPod / iOS WebKit) is detected:
 * - `'native'`: disables the custom multi-layer CSS/SVG progressive blur stack and
 *   renders a single native iOS WebKit material blur (`-webkit-backdrop-filter: saturate(180%) blur(...)`).
 * - `'disabled'`: disables custom progressive blur completely on iOS so native UIKit / SwiftUI
 *   blur views underneath handle the effect.
 * - `'custom'`: forces the multi-layer progressive blur even on iOS.
 */
export type IosBlurStrategy = "native" | "disabled" | "custom";

/**
 * Environment descriptor used to detect iOS devices deterministically.
 */
export interface PlatformDetectionEnv {
  userAgent?: string;
  platform?: string;
  maxTouchPoints?: number;
  /** Optional React Native / Expo Platform.OS value ('ios' | 'android' | 'web') */
  osName?: string;
  /** Optional explicit override for testing or host configuration */
  forceIos?: boolean;
}

/**
 * Result of resolving the platform-specific blur behavior.
 */
export interface PlatformBlurResolution {
  /** Whether an iOS environment was detected */
  isIos: boolean;
  /** Active iOS blur strategy */
  strategy: IosBlurStrategy;
  /** True when custom multi-layer CSS/SVG progressive blur is disabled due to iOS detection */
  shouldDisableCustomBlur: boolean;
  /** True when the single-pass native iOS blur fallback should render */
  shouldUseNativeIosFallback: boolean;
  /** Precomputed native iOS fallback layer style when `shouldUseNativeIosFallback` is true */
  nativeIosLayerStyle: CSSProperties | null;
}

/**
 * Performance telemetry sample measured via `performance.now()` to help developers
 * evaluate the frame-time cost of rendering additional blur layers.
 */
export interface BlurLayerPerformanceSample {
  /** Number of rendered blur layers */
  layers: number;
  /** Maximum blur intensity in px */
  intensity: number;
  /** Active smoothing curve */
  smoothing: BlurSmoothingCurve;
  /** Time in ms taken to compute layer styles and gradient masks via performance.now() */
  layerComputeMs: number;
  /** Time in ms from render start to frame commit via performance.now() */
  frameCommitMs: number;
  /** Marginal frame-time cost (in ms) per additional blur layer */
  costPerLayerMs: number;
  /** Estimated percentage of a 60fps (16.67ms) frame budget consumed */
  frameBudgetPercent: number;
  /** Optimization guidance based on measured frame cost */
  recommendation: "optimal" | "moderate" | "heavy";
}

/**
 * Hardware performance tier for automatic low-end device adaptation.
 */
export type DevicePerformanceTier = "high" | "medium" | "low";

/**
 * Configurable gradient mask stop (100% opacity at the edge, ~50% at middle stop, 0% at far end).
 * Can be passed as `{ offset: '0%', opacity: 1 }` or `{ position: 0, alpha: 1 }` or a raw CSS stop string.
 */
export interface ProgressiveBlurStop {
  /** Stop position along the gradient from edge (0%) to content (100%), or from content (0%) to edge (100%) */
  offset: number | string;
  /** Mask alpha at this stop [0..1] */
  opacity: number;
}

/**
 * Metrics and adaptive blur configuration returned by `useDeviceMetrics` and `useAdaptiveBlurSteps`.
 */
export interface DeviceMetrics {
  /** Detected devicePixelRatio / pixel density (e.g., 1, 2, 3) */
  dpr: number;
  /** Alias for `dpr` representing display pixel density */
  pixelDensity: number;
  /** Viewport width in CSS pixels */
  screenWidth: number;
  /** Viewport height in CSS pixels */
  screenHeight: number;
  /** Total CSS viewport pixels (screenWidth * screenHeight) */
  totalPixels: number;
  /** Whether the screen is a compact/mobile viewport (< 640px) */
  isSmallScreen: boolean;
  /** Whether the display is high-density (dpr >= 2) */
  isHighDpi: boolean;
  /** Whether the device is classified as low-end / low-density for rendering optimization */
  isLowEnd: boolean;
  /** Evaluated hardware/display tier ('low' | 'medium' | 'high') */
  tier: DevicePerformanceTier;
  /** Dynamically adjusted number of mask layers (2 on low-end, 3 on medium, 4 on high-density) */
  maskLayers: number;
  /** Alias for `maskLayers` */
  steps: number;
  /** Dynamically adjusted base blur intensity in px (12px on low-end, 14px on medium, 16px on high-density) */
  blurIntensity: number;
  /** Multiplier applied to custom blur intensities based on display density (0.85 on low-end, 1.0 on medium, 1.15 on high-density) */
  intensityScale: number;
  /** Extra blur multiplier for real device starting edges (header/bottom) vs in-screen container edges (@default 1.25–1.35) */
  deviceEdgeBlurBoost: number;
  /** Blur boost factor for the starting/outer 50% of a blur region vs its inner 50% (@default 1.35) */
  outerHalfBlurBoost: number;
  /** Responsive baseline header height in px (59px on mobile ~393px width, scaling up on tablet/desktop, ~100px with safe-area) */
  responsiveHeaderHeight: number;
}

export type DpiScreenBlurMetrics = DeviceMetrics;

/**
 * Configuration for the SVG fractal-noise / blue-noise dithering layer that breaks up
 * 8-bit alpha & color quantization banding in progressive blur transitions without adding any color tint.
 */
export interface DitheredNoiseConfig {
  /** Whether the SVG noise dithering filter/texture layer is enabled (@default true) */
  enabled?: boolean;
  /** Tiny inline SVG monochromatic noise opacity ~0.03-0.05 (@default 0.035) */
  opacity?: number;
  /** SVG feTurbulence baseFrequency (@default 0.85) */
  baseFrequency?: number;
  /** SVG feTurbulence numOctaves (@default 3) */
  numOctaves?: number;
}

/**
 * Computed optical layer descriptor for a progressive blur stack.
 */
export interface ProgressiveBlurLayerSpec {
  /** 0-based layer index from sharpest (0) to most blurred (layers - 1) */
  index: number;
  /** Normalized progression factor [0..1] after applying the smoothing curve */
  curveFactor: number;
  /** Blur radius in pixels for this layer */
  blurRadiusPx: number;
  /** Region emphasis zone ('inner-50' for the inner 50% toward content, 'outer-50' for the starting/outer 50% at the edge) */
  zone?: "inner-50" | "outer-50";
  /** Dynamic layer-specific opacity threshold [0..1] for render stability and low-end device performance */
  opacityThreshold: number;
  /** CSS linear-gradient mask string with continuous overlapping slice feathering (zero banding/creasing) */
  maskGradient: string;
  /** Complete inline style for this layer (transparent background, no tint, no blend modes) */
  style: CSSProperties;
}

/**
 * Public props for the unified ProgressiveBlur component (`direction`: 'top' | 'bottom' | 'left' | 'right').
 */
export interface ProgressiveBlurProps {
  /**
   * Single directional prop ('top', 'bottom', 'left', 'right') specifying
   * which edge is blurred.
   * @default 'top'
   */
  direction?: BlurDirection;

  /**
   * Placement behavior ('header', 'bottom', or 'edge').
   * @default 'edge'
   */
  placement?: BlurPlacement;

  /**
   * Maximum blur intensity in pixels at the outer edge (configurable 15–48px, default 22px).
   * Setting 0 disables rendering of blur layers.
   * @default 22
   */
  intensity?: number;

  /**
   * Entry feather softness percentage (0–100) controlling how gradually the inner edge
   * transitions from 0% blur into the progressive blur stack without any crease.
   * @default 28
   */
  feather?: number;

  /**
   * Number of stacked blur layers used to eliminate visible bands.
   * @default 7
   */
  layers?: number;

  /**
   * Smoothing / easing curve controlling linear vs non-linear blur density gradients
   * across layers ('smoothstep' | 'exponential' | 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out').
   * @default 'smoothstep'
   */
  smoothing?: BlurSmoothingCurve;

  /**
   * Alias for `smoothing` allowing developers to specify the layer density easing curve.
   */
  easing?: BlurSmoothingCurve;

  /**
   * CSS `transition-timing-function` applied to dynamic blur transitions.
   * @default 'cubic-bezier(0.22, 1, 0.36, 1)'
   */
  blurEasing?: string;

  /**
   * Transition duration in milliseconds used alongside `blurEasing`.
   * @default 240
   */
  blurTransitionDurationMs?: number;

  /**
   * Transition size in px (or CSS length).
   * - Header placement defaults to `96px` + `blurOffset` (`4px` -> `100px`).
   * - Edge placement (`top`, `bottom`, `left`, `right`) defaults to `36px` (configurable `24–48px`).
   */
  size?: number | string;

  /**
   * Alias for `size` (transition size in px or CSS length).
   */
  transitionSize?: number | string;

  /**
   * Optional explicit height override (px or CSS length/percentage).
   */
  height?: number | string;

  /**
   * Optional explicit width override (px or CSS length/percentage).
   */
  width?: number | string;

  /**
   * Optional ref to the header / toolbar container `div`.
   * When provided, ProgressiveBlur observes the container's bounding dimension
   * (e.g. a 96px header area) and adapts its size automatically while adding `blurOffset` (0–8px, default 4px -> 100px).
   */
  targetRef?: RefObject<HTMLElement | null>;

  /**
   * Optional explicit measured dimension (in px) of the dependent header/action container div (e.g. `96` px).
   */
  targetSize?: number;

  /**
   * Blur offset (extra spacing in pixels, configurable `0` to `8` px, default `4` px)
   * added to the header/target area dimension (e.g., `96px + 4px = 100px`).
   * @default 4
   */
  blurOffset?: number;

  /**
   * Positional offset in pixels from the anchored edge (`top`, `bottom`, `left`, `right`).
   * @default -12 (for header/bottom) or 0 (for container edges)
   */
  edgeOffset?: number;

  /**
   * Pointer events behavior on the blur overlay and all internal layers.
   * Ensures buttons and text beneath the blur remain clickable and selectable.
   * @default 'none'
   */
  pointerEvents?: CSSProperties["pointerEvents"];

  /**
   * Controls how `ProgressiveBlur` behaves when an iOS device is detected:
   * - `'native'` (default): disables custom multi-layer progressive blur and uses native iOS material blur fallback.
   * - `'disabled'`: disables web progressive blur completely so native iOS UIVisualEffectView handles blur.
   * - `'custom'`: keeps the multi-layer progressive blur on iOS.
   * @default 'native'
   */
  iosBlurStrategy?: IosBlurStrategy;

  /**
   * Optional environment override for deterministic iOS platform testing.
   */
  platformEnvOverride?: PlatformDetectionEnv;

  /**
   * Enable lazy / on-demand layer mounting via `IntersectionObserver` so off-screen
   * blur sections do not consume GPU backdrop-filter resources until needed.
   * @default true
   */
  lazy?: boolean;

  /**
   * Whether to automatically add the matching edge's device safe-area inset
   * to the transition dimension.
   */
  safeArea?: boolean;

  /**
   * Optional explicit safe-area inset override in pixels, or partial SafeAreaInsets.
   */
  safeAreaInsets?: Partial<SafeAreaInsets>;

  /**
   * Cardinal edge position ('top' | 'bottom' | 'left' | 'right') or CSS positioning strategy ('absolute' | 'fixed' | 'sticky').
   * When set to `'top' | 'bottom' | 'left' | 'right'`, configures the blur edge direction directly.
   * @default 'top' (or 'absolute' when `direction` is specified)
   */
  position?: BlurDirection | "absolute" | "fixed" | "sticky";

  /**
   * Explicit CSS position strategy ('absolute' | 'fixed' | 'sticky') when `position` is used for cardinal direction.
   */
  cssPosition?: "absolute" | "fixed" | "sticky";

  /**
   * Blur radius in pixels (default 14px, within the 12–16px reference range).
   * Alias for `intensity`.
   * @default 14
   */
  blur?: number;

  /**
   * Custom gradient stops for the mask-image linear-gradient (100% opacity at the edge, ~50% at the middle stop, 0% at the far end).
   * Can be passed as an array of `ProgressiveBlurStop` objects (`{ offset, opacity }`) or CSS stop strings (`['rgba(0,0,0,1) 0%', 'rgba(0,0,0,0.5) 50%', 'rgba(0,0,0,0) 100%']`).
   */
  stops?: Array<ProgressiveBlurStop | string>;

  /**
   * Toggle tiny inline SVG monochromatic noise texture (opacity ~0.03–0.05) to reduce banding without tinting or shifting colors.
   * @default true
   */
  noise?: boolean;

  /**
   * Optional z-index for layering over scrolling content.
   * @default 20
   */
  zIndex?: number;

  /**
   * Optional theme mode ('light' | 'dark') to centrally apply dark-mode glass compositing
   * stabilization without modifying light-mode styling. Automatically reads from `<ThemeProvider>`
   * or `document.documentElement` when omitted.
   */
  theme?: "light" | "dark";

  /**
   * Enable CSS SVG fractal-noise dithering layer over the progressive blur mask to break up
   * 8-bit color/alpha quantization banding without introducing any color tint.
   * @default true
   */
  ditherNoise?: boolean | DitheredNoiseConfig;

  /**
   * Automatically scale down blur steps on low-end / memory-constrained devices
   * while preserving overlapping slice mask smoothness.
   * @default false
   */
  adaptForLowEndDevices?: boolean;

  /**
   * Enable `performance.now()` frame-time monitoring and console logging when `layers` or `intensity` changes.
   * @default false
   */
  enablePerformanceMonitor?: boolean;

  /**
   * Optional callback receiving the measured `BlurLayerPerformanceSample` whenever layers render.
   */
  onPerformanceSample?: (sample: BlurLayerPerformanceSample) => void;

  /**
   * Optional CSS class name for the outer container.
   */
  className?: string;

  /**
   * Optional inline styles merged onto the outer container.
   */
  style?: CSSProperties;

  /**
   * Test identifier mapped to both `data-testid` (Web) and `testID` (React Native).
   */
  testId?: string;

  /**
   * Alias for `testId` to support React Native / Expo conventions directly.
   */
  testID?: string;
}

/**
 * Props for preset variants where `direction` and `placement` are pre-configured.
 */
export type ProgressiveBlurVariantProps = Omit<
  ProgressiveBlurProps,
  "direction" | "placement"
> & {
  direction?: BlurDirection;
  placement?: BlurPlacement;
};
