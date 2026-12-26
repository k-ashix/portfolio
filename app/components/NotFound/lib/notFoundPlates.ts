import type { NotFoundPlate, NotFoundSequenceItem } from "./notFoundTypes";

// --- 404 PLATE SEQUENCE ---

// Complete 51-plate match-cut / jump-cut sequence shared by Light (`paper`)
// and Dark (`ink`), including the signature "YOU FOUND BUT LOST" frame.
const BASE_PLATES: readonly NotFoundPlate[] = [
  { form: "statement", words: ["NOTHING", "HERE"], accent: 1 },
  { form: "edge", words: ["NOTHING", "HERE"] },
  { form: "columns", words: ["NOTHING", "HERE", "NOTHING"] },
  { form: "bleed", words: ["NOTHING", "HERE"] },
  { form: "disc", words: ["NOTHING", "HERE"] },

  { form: "split", words: ["PAGE", "GONE"] },
  { form: "numeral", words: ["PAGE", "GONE"], align: "left" },
  { form: "ghost", words: ["PAGE", "GONE"] },
  { form: "ticker", words: ["PAGE", "GONE"], accent: 0 },
  { form: "stair", words: ["PAGE", "GONE", "PAGE"] },

  { form: "band", words: ["LOST", "SIGNAL"], accent: 1 },
  { form: "bleed", words: ["SIGNAL"] },
  { form: "statement", words: ["LOST", "SIGNAL"], align: "right", accent: 0 },
  { form: "vertical", words: ["LOST", "SIGNAL"] },
  { form: "columns", words: ["LOST", "SIGNAL", "LOST"] },

  { form: "disc", words: ["DEAD", "END"] },
  { form: "mark", words: ["DEAD", "END"] },
  { form: "statement", words: ["DEAD", "END"], align: "center" },
  { form: "split", words: ["DEAD", "END"] },
  { form: "edge", words: ["DEAD", "END"] },

  { form: "columns", words: ["OFF", "THE", "GRID"] },
  { form: "vertical", words: ["OFF", "THE", "GRID"] },
  { form: "bleed", words: ["OFF", "THE", "GRID"] },
  { form: "split", words: ["OFF", "GRID"] },
  { form: "disc", words: ["OFF", "THE", "GRID"] },

  { form: "mark", words: ["EMPTY", "FRAME"] },
  { form: "ghost", words: ["EMPTY", "FRAME"] },
  { form: "statement", words: ["EMPTY", "FRAME"], accent: 0 },
  { form: "stair", words: ["EMPTY", "FRAME", "EMPTY"] },
  { form: "band", words: ["EMPTY", "FRAME"], accent: 0 },

  { form: "numeral", words: ["VOID"] },
  { form: "bleed", words: ["VOID"] },
  { form: "statement", words: ["VOID"], align: "center" },
  { form: "vertical", words: ["VOID"] },
  { form: "columns", words: ["VOID", "VOID", "VOID"] },

  { form: "ticker", words: ["WRONG", "TURN"], accent: 0 },
  { form: "bleed", words: ["WRONG", "TURN"] },
  { form: "disc", words: ["WRONG", "TURN"] },
  { form: "split", words: ["WRONG", "TURN"] },
  { form: "edge", words: ["WRONG", "TURN"] },

  { form: "statement", words: ["STILL", "HERE"], accent: 1 },
  { form: "stair", words: ["STILL", "HERE", "STILL"] },
  { form: "split", words: ["STILL", "HERE"] },
  { form: "numeral", words: ["STILL", "HERE"] },
  { form: "vertical", words: ["STILL", "HERE"] },

  { form: "edge", words: ["END", "OF", "404"] },
  {
    form: "statement",
    words: ["YOU", "FOUND", "BUT LOST"],
    align: "center",
    accent: 2,
  },
  { form: "ghost", words: ["END", "OF", "404"] },
  { form: "ticker", words: ["END", "OF", "404"], accent: 2 },
  { form: "bleed", words: ["END", "OF", "404"] },
  { form: "mark", words: ["END", "OF", "404"] },
];

// --- 404 PLATE SEQUENCE (END) ---

function buildThemedSequence(
  field: "paper" | "ink"
): readonly NotFoundSequenceItem[] {
  return BASE_PLATES.map((plate, index) => ({
    ...plate,
    index,
    field,
  }));
}

const LIGHT_PLATES = buildThemedSequence("paper");
const DARK_PLATES = buildThemedSequence("ink");

export const TOTAL_NOT_FOUND_PLATES = BASE_PLATES.length;

export function notFoundPlatesForTheme(
  theme: "dark" | "light"
): readonly NotFoundSequenceItem[] {
  return theme === "light" ? LIGHT_PLATES : DARK_PLATES;
}

export function notFoundPlateAt(
  index: number,
  theme: "dark" | "light" = "dark"
): NotFoundSequenceItem {
  const list = notFoundPlatesForTheme(theme);
  const safeIndex =
    ((Math.trunc(index) % list.length) + list.length) % list.length;
  return list[safeIndex];
}
