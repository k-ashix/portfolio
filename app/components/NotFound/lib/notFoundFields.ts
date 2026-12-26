import type { CSSProperties } from "react";
import type { NotFoundField } from "./notFoundTypes";

// --- FIELD PALETTES ---

// Ink/ground and muted/ground clear 4.5:1; signal clears 3:1 for display type.
export const NOT_FOUND_FIELD_STYLE = {
  paper: {
    "--ground": "oklch(92.6% 0.014 84)",
    "--ink": "oklch(20% 0.012 80)",
    "--signal": "oklch(55% 0.19 32)",
    "--muted": "oklch(45% 0.012 82)",
    "--rule": "oklch(79% 0.012 82)",
    "--disc": "oklch(55% 0.19 32)",
    "--disc-ink": "oklch(96% 0.012 84)",
  },
  ink: {
    "--ground": "oklch(19.5% 0.011 80)",
    "--ink": "oklch(93.4% 0.012 84)",
    "--signal": "oklch(64% 0.185 36)",
    "--muted": "oklch(71% 0.012 84)",
    "--rule": "oklch(34% 0.008 80)",
    "--disc": "oklch(64% 0.185 36)",
    "--disc-ink": "oklch(17% 0.012 80)",
  },
} as Record<NotFoundField, CSSProperties>;

// --- FIELD PALETTES (END) ---
