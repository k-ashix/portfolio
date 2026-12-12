import "./sphere-showcase.css";

// --- PUBLIC ENTRY POINT ---
export { SphereShowcase } from "./lib/SphereShowcase";
export { createSphereEngine } from "./lib/sphere-engine";
export { SPHERE_DEFAULT_CONFIG, SSOT_SLIDES } from "./lib/constants";

export type {
  CanvasMode,
  SphereEngineHandle,
  SphereFonts,
  SpherePalette,
  SphereShowcaseConfig,
  SphereShowcaseCopy,
  SphereShowcaseProps,
  SphereSlideItem,
} from "./lib/types";
// --- PUBLIC ENTRY POINT (END) ---
