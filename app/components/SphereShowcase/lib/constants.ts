import type { SphereShowcaseConfig, SphereSlideItem } from "./types";

// --- SSOT SLIDE INVENTORY ---
// Temporary numbered test slides (1.webp .. 60.webp under public/assets/sphere-showcase/slides/).
// Replace `SSOT_SLIDES` (or pass `slides` prop to `<SphereShowcase />`) with final portfolio media when ready.
const TEST_SLIDE_COUNT = 60;

export const SSOT_SLIDES: SphereSlideItem[] = Array.from(
  { length: TEST_SLIDE_COUNT },
  (_, idx) => {
    const num = idx + 1;
    return {
      id: `slide-${num}`,
      src: `/assets/sphere-showcase/slides/${num}.webp`,
      alt: `Showcase slide ${num}`,
      eyebrow: `${String(num).padStart(2, "0")} — Showcase Study`,
      title: `Showcase Study ${String(num).padStart(2, "0")}`,
      subtitle: "Interactive 3D Case Study Skeleton",
      description:
        "Placeholder story summary for this sphere panel. Replace with the project overview, architecture notes, and key outcomes.",
      storyParagraphs: [
        "Each card carries its own self-contained story sequence that emerges from behind the hero frame and tucks cleanly back before the return wave.",
        "Use this skeleton to add project context, design decisions, and engineering trade-offs tailored to each slide.",
      ],
    };
  }
);
// --- SSOT SLIDE INVENTORY (END) ---

// --- SSOT KEYFRAME TABLES ---
export const CAMERA_FOV = 45;
export const CAMERA_NEAR = 0.1;
export const CAMERA_FAR = 500;

export const DATA_CAMERA_3D = {
  p7: [-20, 0, 0] as const,
};

export const DATA_VR_MASK_3D = {
  p0: [15.5, -34.5, 0] as const,
  r0: [0, 0, Math.PI / 2 - 0.32] as const,
  s0: [50, 50, 50] as const,
  p1: [4, -21, 0.18] as const,
  r1: [0, 0, Math.PI / 2 - 0.48] as const,
  p2: [-10.5, -2.1, 0.35] as const,
  r2: [0, 0, 0] as const,
  p3: [-25.5, -1.7, 0.2] as const,
  p5: [-40, -1.7, 0] as const,
};

export const DATA_SPHERE_3D = {
  p0: [68, 0, 0.3] as const,
  // Framed ~85% viewport height at cutscene landing (d=29.5) with smooth manual zoom-in afterward
  p1: [9.5, 0, 0] as const,
  // Zooms steadily closer toward camera during radial explosion (0.44 -> 0.78)
  p2: [-4, 0, 0] as const,
  s0: [0, 0, 0] as const,
  s1: [1, 1, 1] as const,
  panelWidth: 3,
  panelHeight: (3 * 9) / 16,
  curvatureFactor: 0.1,
  explosionMultiplier: 1.75,
};

export const HEADSET_VISOR_MESH_NAME = "Object_195";
export const RGB_SHIFT_ANGLE = 2;
export const RGB_SHIFT_SPHERE_AMOUNT = 0.0012;
// --- SSOT KEYFRAME TABLES (END) ---

// --- DEFAULT PUBLIC CONFIG ---
// Asset URLs live under `public/assets/sphere-showcase/` for easy replacement.
export const SPHERE_DEFAULT_CONFIG: SphereShowcaseConfig = {
  slides: SSOT_SLIDES,
  // 3D headset GLB + Draco decoder + HDR environment
  headsetModelUrl: "/assets/sphere-showcase/models/headset.glb",
  dracoDecoderPath: "/assets/sphere-showcase/draco/",
  hdrUrl: "/assets/sphere-showcase/hdr/studio_small_08_1k.hdr",
  copy: {
    introPrimary: "ENTER THE WORLD",
    introAccent: "OF MY",
    introWords: ["Innovations.", "Thinking.", "Creations."],
    revealStatement:
      "Behind every element there is a journey.\nArchitected, tested, and shipped\nwith Ownership.",
    ctaLabel: "About Me",
    ctaHref: "#about",
    ctaTarget: "_self",
  },
  palette: {
    lightTop: "var(--theme-bg, #000000)",
    lightBottom: "var(--theme-bg, #000000)",
    darkTop: "#000000",
    inkDark: "var(--theme-fg, #f6f5f0)",
    accentViolet: "var(--color-loader-accent, #fa3600)",
    mutedInk: "rgba(246, 245, 240, 0.48)",
  },
  trackHeight: "560svh",
  rgbShiftSphereAmount: RGB_SHIFT_SPHERE_AMOUNT,
  panelCount: 80,
  sphereRadius: 10,
  idleSpinSpeed: -0.08,
};
// --- DEFAULT PUBLIC CONFIG (END) ---
