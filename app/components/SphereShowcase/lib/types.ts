import type { ReactNode } from "react";

// --- PUBLIC DOMAIN TYPES ---
export interface SphereSlideItem {
  /** Unique slide identifier used as key and telemetry handle */
  id: string;
  /** Image URL or path mapped onto the curved 16:9 sphere panel */
  src: string;
  /** Descriptive label for accessibility and debugging */
  alt: string;
}

export interface SphereShowcaseCopy {
  /** Primary uppercase headline line shown above the connector */
  introPrimary: string;
  /** Connector uppercase headline line */
  introAccent: string;
  /** Scroll-cycled editorial italic focal words closing the intro headline */
  introWords: readonly string[];
  /** Statement revealed after the sphere explodes outward */
  revealStatement: string;
  /** Text label inside the white pill CTA button */
  ctaLabel: string;
  /** Destination href for the CTA link */
  ctaHref: string;
  /** Target attribute for the CTA link */
  ctaTarget?: "_self" | "_blank";
}

export interface SpherePalette {
  /** Light entry backdrop top & bottom hex pair */
  lightTop: string;
  lightBottom: string;
  /** Dark sphere backdrop hex */
  darkTop: string;
  /** Primary dark ink color (#120042) */
  inkDark: string;
  /** Primary accent color (#fa3600) */
  accentViolet: string;
  /** Unrevealed word ink during dark statement reveal */
  mutedInk: string;
}

export interface SphereFonts {
  /** User-defined display font family or CSS variable; overrides portfolio --font-display */
  display?: string;
  /** User-defined editorial italic font family or CSS variable; overrides portfolio --font-editorial */
  editorial?: string;
  /** User-defined body font family or CSS variable; overrides portfolio --font-body */
  body?: string;
  /** Optional Next.js font `.variable` or `.className` tokens attached to the section container */
  className?: string;
}

export interface SphereShowcaseConfig {
  /** List of slide images tiled modulo-wise across all sphere slots */
  slides: SphereSlideItem[];
  /** Draco-compressed GLB headset model URL */
  headsetModelUrl: string;
  /** Local directory path containing draco_decoder.wasm and wrapper */
  dracoDecoderPath: string;
  /** Studio equirectangular HDR environment map URL */
  hdrUrl: string;
  /** Typography and CTA copy */
  copy: SphereShowcaseCopy;
  /** Color tokens aligned with website SSOT */
  palette: SpherePalette;
  /** Total scroll track height (default "480svh") */
  trackHeight: string;
  /** Subtle optical RGB edge amount on the sphere only (0 during headset zoom) */
  rgbShiftSphereAmount: number;
  /** Sphere panel count along Fibonacci lattice (default 80) */
  panelCount: number;
  /** Sphere radius in Three.js world units (default 10) */
  sphereRadius: number;
  /** Continuous sphere Y-axis spin speed in rad/s (default -0.08) */
  idleSpinSpeed: number;
}

export type CanvasMode = "sticky" | "fixed";

export interface SphereShowcaseProps {
  /** Override any subset of default SSOT assets, copy, or palette */
  config?: Partial<Omit<SphereShowcaseConfig, "copy" | "palette">> & {
    copy?: Partial<SphereShowcaseCopy>;
    palette?: Partial<SpherePalette>;
  };
  /** Shortcut override for slide textures (automatically tiles across 80 slots) */
  slides?: SphereSlideItem[];
  /** Shortcut override for the headset GLB model URL */
  headsetModelUrl?: string;
  /** Shortcut override for the HDR environment map URL */
  hdrUrl?: string;
  /** Optional user-defined fonts that take precedence over built-in assets/fonts */
  fonts?: SphereFonts;
  /** Sticky keeps WebGL scoped inside the section for multi-section stitching */
  canvasMode?: CanvasMode;
  /** Enable Lenis smooth scroll instance owned by this feature (default false) */
  smoothScroll?: boolean;
  /** Optional external progress override [0..1] for controlled scrubbing */
  progress?: number;
  /** Imperative callback invoked on scroll progress updates without triggering re-renders */
  onProgress?: (progress: number) => void;
  /** Invoked when the 3D headset model finishes loading or falls back */
  onReady?: () => void;
  /** Invoked when WebGL fails to initialize */
  onWebGLError?: (reason: string) => void;
  /** Custom fallback node rendered when WebGL is unavailable */
  fallback?: ReactNode;
  /** Optional extra className applied to the outer ImmersionTrack container */
  className?: string;
}

export interface SphereEngineHandle {
  /** Seek the full Three.js + shader + camera choreography to normalized progress [0..1] */
  setProgress: (progress: number, immediate?: boolean) => void;
  /** Restrict mouse tilt under reduced-motion preference */
  setReducedMotion: (reduced: boolean) => void;
  /** Hot-swap slide textures at runtime without tearing down the WebGL context */
  updateSlides: (slides: SphereSlideItem[]) => void;
  /** Update dynamic runtime configuration (spin speed, RGB shift) without recreating WebGL */
  updateConfig: (partial: Pick<SphereShowcaseConfig, "idleSpinSpeed" | "rgbShiftSphereAmount">) => void;
  /** Synchronize viewport dimensions after container resize */
  resize: () => void;
  /** Cancel loops, listeners, GPU geometries, materials, textures, and composer */
  destroy: () => void;
}
// --- PUBLIC DOMAIN TYPES (END) ---
