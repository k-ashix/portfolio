import type { ReactNode } from "react";

// --- PUBLIC DOMAIN TYPES ---
export interface SphereStoryImage {
  /** Image URL or path rendered inside the card's scrollable story column */
  src: string;
  /** Accessible description for the inline story image */
  alt: string;
  /** Optional caption rendered beneath the inline story image */
  caption?: string;
}

export interface SphereSlideItem {
  /** Unique slide identifier used as key and telemetry handle */
  id: string;
  /** Image URL or path mapped onto the curved 16:9 sphere panel */
  src: string;
  /** Descriptive label for accessibility and debugging */
  alt: string;
  /** Optional eyebrow label shown above the story title */
  eyebrow?: string;
  /** Optional showcase heading for the opened story panel */
  title?: string;
  /** Optional secondary subtitle beneath the heading */
  subtitle?: string;
  /** Optional lead summary paragraph above story blocks */
  description?: string;
  /** Optional ordered story paragraphs rendered inside the card's scrollable story column */
  storyParagraphs?: readonly string[];
  /** Optional inline story images rendered inside the story column */
  storyImages?: readonly SphereStoryImage[];
}

export interface SpherePanelClickPayload {
  /** Slide metadata associated with the clicked 3D sphere panel */
  slide: SphereSlideItem;
  /** Fibonacci lattice slot index (0..panelCount-1) */
  slotIndex: number;
  /** Viewport bounding box of the clicked 3D panel at click time */
  originRect: {
    left: number;
    top: number;
    width: number;
    height: number;
  };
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
  /** Pause or resume idle sphere spin & pointer parallax (e.g. while a card modal is open) */
  setPaused: (paused: boolean) => void;
  /** Enable or disable panel hover/click raycasting (e.g. when scrolled away from resting sphere) */
  setInteractive: (enabled: boolean) => void;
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
