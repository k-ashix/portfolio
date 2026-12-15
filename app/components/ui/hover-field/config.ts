export type GridEdge = "line" | "marks" | "none";
export type BottomEdge = "open" | GridEdge;

export interface DotsOptions {
  /** Dots across one grid cell. Default 18. */
  perCell?: number;
  /** First grid column that holds dots, counted from 1. Default 1. */
  fromColumn?: number;
  /** Last grid column that holds dots, counted from 1. Default 6. */
  toColumn?: number;
  /** Dot diameter at rest, in px. Default 1.2. */
  restSize?: number;
  /** CSS color for resting dots. */
  restColor?: string;
  /** Dot diameter under the cursor, in px. Default 5. */
  activeSize?: number;
  /** CSS color under the cursor. */
  activeColor?: string;
  /** Cursor reach, in px. Default 200. */
  reach?: number;
  /** Time for the cursor trail to fade, in seconds. Default 1. */
  trail?: number;
  /** Maximum distance dots move away from the cursor, in px. Default 4. */
  push?: number;
  /** First grid row that holds dots, counted from 1. Default 1. */
  fromRow?: number;
  /** Last grid row that holds dots; 0 means to the bottom. Default 0. */
  toRow?: number;
  /** Canvas resolution factor, capped by the screen pixel ratio. Default 1.5. */
  quality?: number;
}

export interface HoverFieldOptions {
  /** Hairline grid columns. Default 4. */
  columns?: number;
  /** Optional split position (0.15..0.85) for the inner line when columns === 2. */
  columnSplit?: number;
  /** Cell width divided by cell height. Default 1.2. */
  cellRatio?: number;
  /** Space from the field edge to the outer grid lines, in px. Default 9. */
  inset?: number;
  /** Top edge treatment. Default "none". */
  topEdge?: GridEdge;
  /** Bottom edge treatment. "open" lets rows run past the bottom. Default "open". */
  bottomEdge?: BottomEdge;
  /** Draw the two outermost vertical lines. Default false. */
  outerVerticals?: boolean;
  /** Draw plus-marks on the outermost left/right edges. Default true. */
  outerMarks?: boolean;
  /** Hairline color. */
  lineColor?: string;
  /** Hairline thickness, in px; 0 hides the lines. Default 1. */
  lineWidth?: number;
  /** Plus-mark color at line intersections. */
  markColor?: string;
  /** Plus-mark width and height, in px; 0 hides the marks. Default 9. */
  markSize?: number;
  /** Plus-mark stroke thickness, in px; 0 hides the marks. Default 1. */
  markWidth?: number;
  /** Space between a mark and the lines that meet it, in px. Default 10. */
  markGap?: number;
  /** Background behind the lines and dots. Default "transparent". */
  background?: string;
  /** Cursor-reactive dot field. */
  dots?: DotsOptions;
}

export interface ResolvedDotsOptions {
  perCell: number;
  fromColumn: number;
  toColumn: number;
  restSize: number;
  restColor: string;
  activeSize: number;
  activeColor: string;
  reach: number;
  trail: number;
  push: number;
  fromRow: number;
  toRow: number;
  quality: number;
}

export interface ResolvedHoverFieldOptions {
  columns: number;
  columnSplit: number;
  cellRatio: number;
  inset: number;
  topEdge: GridEdge;
  bottomEdge: BottomEdge;
  outerVerticals: boolean;
  outerMarks: boolean;
  lineColor: string;
  lineWidth: number;
  markColor: string;
  markSize: number;
  markWidth: number;
  markGap: number;
  background: string;
  dots: ResolvedDotsOptions;
}

export interface HoverFieldController {
  /**
   * Replace all options. Rebuilds the field and clears the current trail only
   * when a resolved value changed; identical options are a no-op.
   */
  update(options?: HoverFieldOptions): void;
  /** Remove listeners, observers, and visuals. */
  destroy(): void;
}

const DOTS_DEFAULTS: ResolvedDotsOptions = {
  perCell: 18,
  fromColumn: 1,
  toColumn: 6,
  restSize: 1.2,
  restColor: "rgba(250, 54, 0, 0)",
  activeSize: 5,
  activeColor: "var(--theme-field-dot-active, #fa3600)",
  reach: 220,
  trail: 1.5,
  push: 3.5,
  fromRow: 1,
  toRow: 0,
  quality: 1.5,
};

const DEFAULTS: ResolvedHoverFieldOptions = {
  columns: 4,
  columnSplit: 0.5,
  cellRatio: 1.2,
  inset: 0,
  topEdge: "none",
  bottomEdge: "open",
  outerVerticals: false,
  outerMarks: true,
  lineColor: "var(--theme-field-line, rgba(246, 245, 240, 0.07))",
  lineWidth: 1,
  markColor: "var(--theme-field-mark, rgba(246, 245, 240, 0.16))",
  markSize: 9,
  markWidth: 1,
  markGap: 10,
  background: "transparent",
  dots: DOTS_DEFAULTS,
};

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function numberOr(
  value: unknown,
  fallback: number,
  min: number,
  max: number,
  integer = false
): number {
  const numeric =
    typeof value === "number" && Number.isFinite(value) ? value : fallback;
  const bounded = Math.min(max, Math.max(min, numeric));
  return integer ? Math.round(bounded) : bounded;
}

function stringOr(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() !== ""
    ? value.trim()
    : fallback;
}

function edgeOr<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T
): T {
  return typeof value === "string" && allowed.includes(value as T)
    ? (value as T)
    : fallback;
}

const GRID_EDGES = ["line", "marks", "none"] as const;
const BOTTOM_EDGES = ["open", "line", "marks", "none"] as const;

export interface ResponsiveFieldDefaults {
  columns?: number;
  columnSplit?: number;
  cellRatio?: number;
  perCell?: number;
  outerMarks?: boolean;
  restColor?: string;
}

export function resolveHoverFieldOptions(
  input: HoverFieldOptions | undefined,
  responsive?: ResponsiveFieldDefaults
): ResolvedHoverFieldOptions {
  const options = input ?? {};
  const dots = (options.dots ?? {}) as DotsOptions;
  const d = DOTS_DEFAULTS;

  return {
    columns: numberOr(
      options.columns,
      responsive?.columns ?? DEFAULTS.columns,
      1,
      12,
      true
    ),
    columnSplit: numberOr(
      options.columnSplit,
      responsive?.columnSplit ?? DEFAULTS.columnSplit,
      0.15,
      0.85
    ),
    cellRatio: numberOr(
      options.cellRatio,
      responsive?.cellRatio ?? DEFAULTS.cellRatio,
      0.3,
      3
    ),
    inset: numberOr(options.inset, DEFAULTS.inset, 0, 80),
    topEdge: edgeOr(options.topEdge, GRID_EDGES, DEFAULTS.topEdge),
    bottomEdge: edgeOr(options.bottomEdge, BOTTOM_EDGES, DEFAULTS.bottomEdge),
    outerVerticals:
      typeof options.outerVerticals === "boolean"
        ? options.outerVerticals
        : DEFAULTS.outerVerticals,
    outerMarks:
      typeof options.outerMarks === "boolean"
        ? options.outerMarks
        : (responsive?.outerMarks ?? DEFAULTS.outerMarks),
    lineColor: stringOr(options.lineColor, DEFAULTS.lineColor),
    lineWidth: numberOr(options.lineWidth, DEFAULTS.lineWidth, 0, 4),
    markColor: stringOr(options.markColor, DEFAULTS.markColor),
    markSize: numberOr(options.markSize, DEFAULTS.markSize, 0, 40),
    markWidth: numberOr(options.markWidth, DEFAULTS.markWidth, 0, 4),
    markGap: numberOr(options.markGap, DEFAULTS.markGap, 0, 60),
    background: stringOr(options.background, DEFAULTS.background),
    dots: {
      perCell: numberOr(
        dots.perCell,
        responsive?.perCell ?? d.perCell,
        2,
        40,
        true
      ),
      fromColumn: numberOr(dots.fromColumn, d.fromColumn, 1, 12, true),
      toColumn: numberOr(dots.toColumn, d.toColumn, 1, 12, true),
      restSize: numberOr(dots.restSize, d.restSize, 0, 6),
      restColor: stringOr(
        dots.restColor,
        responsive?.restColor ?? d.restColor
      ),
      activeSize: numberOr(dots.activeSize, d.activeSize, 0, 12),
      activeColor: stringOr(dots.activeColor, d.activeColor),
      reach: numberOr(dots.reach, d.reach, 20, 600),
      trail: numberOr(dots.trail, d.trail, 0.1, 3),
      push: numberOr(dots.push, d.push, 0, 20),
      fromRow: numberOr(dots.fromRow, d.fromRow, 1, 20, true),
      toRow: numberOr(dots.toRow, d.toRow, 0, 20, true),
      quality: numberOr(dots.quality, d.quality, 1, 2),
    },
  };
}
