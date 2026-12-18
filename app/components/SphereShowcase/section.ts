import "./sphere-showcase.css";

// Slim root entry point for pages importing only `<SphereShowcase />`, keeping
// Three.js engine and card-stage modules out of the initial dev/prod chunk graph.
export { SphereShowcase } from "./lib/SphereShowcase";

export type {
  CanvasMode,
  SphereFonts,
  SpherePalette,
  SpherePanelClickPayload,
  SphereShowcaseConfig,
  SphereShowcaseCopy,
  SphereShowcaseProps,
  SphereSlideItem,
  SphereStoryImage,
} from "./lib/types";
