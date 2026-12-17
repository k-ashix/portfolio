import "./sphere-showcase.css";

// --- PUBLIC ENTRY POINT ---
export { SphereShowcase } from "./lib/SphereShowcase";
export { SphareShowcaseCard, SphareShowcaseStage } from "./lib/SphareShowcaseCard";
export { createSphereEngine } from "./lib/sphere-engine";
export { SPHERE_DEFAULT_CONFIG, SSOT_SLIDES } from "./lib/constants";

export type {
  DomRectLike,
  SphareCustomScrollSource,
  SphareLenisLike,
  SphareRibbonConfig,
  SphareScrollSource,
  SphareShowcaseCardProps,
  SphareShowcaseStageProps,
} from "./lib/SphareShowcaseCard";

export type {
  CanvasMode,
  SphereEngineHandle,
  SphereFonts,
  SpherePalette,
  SpherePanelClickPayload,
  SphereShowcaseConfig,
  SphereShowcaseCopy,
  SphereShowcaseProps,
  SphereSlideItem,
  SphereStoryImage,
} from "./lib/types";
// --- PUBLIC ENTRY POINT (END) ---
