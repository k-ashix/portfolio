// --- PUBLIC TYPES ---

export type NotFoundFormName =
  | "statement"
  | "bleed"
  | "stair"
  | "split"
  | "ghost"
  | "disc"
  | "band"
  | "mark"
  | "ticker"
  | "numeral"
  | "columns"
  | "vertical"
  | "edge";

export type NotFoundAlign = "left" | "center" | "right";

export type NotFoundField = "paper" | "ink";

export type NotFoundPlate = {
  form: NotFoundFormName;
  words: readonly string[];
  align?: NotFoundAlign;
  accent?: number;
};

export type NotFoundSequenceItem = NotFoundPlate & {
  index: number;
  field: NotFoundField;
};

export type NotFoundProps = {
  /** Milliseconds a plate holds before the next cut. Default 2400. */
  interval?: number;
  /** Fixed starting plate, or "random" (default) to open anywhere in the sequence. */
  start?: number | "random";
  className?: string;
};

// --- PUBLIC TYPES (END) ---
