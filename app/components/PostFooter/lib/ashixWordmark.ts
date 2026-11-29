/**
 * Parametric stage constants and initial SSR bounds for the PostFooter blueprint
 * stage (`viewBox="0 0 1200 125"`). On mount (`document.fonts.ready`),
 * PostFooterWordmark snaps the dashed box and crosshairs directly to `text.getBBox()`.
 */

export const POST_FOOTER_STAGE_VIEWBOX = "0 0 1200 125";
export const POST_FOOTER_STAGE_WIDTH = 1200;
export const POST_FOOTER_STAGE_HEIGHT = 125;
export const POST_FOOTER_GRID_CELL = 25;

export const ASHIX_WORDMARK_TEXT = "ASHIX";
export const ASHIX_TEXT_Y = 84;
export const ASHIX_FRAME_PAD_X = 24;
export const ASHIX_FRAME_PAD_Y = 7;

export interface FrameMetrics {
  x: number;
  y: number;
  width: number;
  height: number;
  midY: number;
}

/** SSR default bounds matching Jost 900 at 152px + 0.34em tracking (bottom ~10% overflow). */
export const DEFAULT_ASHIX_FRAME: FrameMetrics = {
  x: 184,
  y: 24,
  width: 832,
  height: 112,
  midY: 80,
};
