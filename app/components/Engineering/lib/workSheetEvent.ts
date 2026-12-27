// --- WORK COVERSHEET EVENT & QUERY CONTRACT ---

export const WORK_QUERY_PARAM = "work";
export const OPEN_WORK_SHEET_EVENT = "portfolio:open-work";

// Canonical IDs match `ENGINEERING_PROJECTS`, `STORY_LOADERS`, and `WORK_LINKS`.
// TODO: When dedicated full-README `/work/[slug]` routes ship (not the compact
// homepage sheet), map these canonical hyphenated IDs directly and optionally
// redirect shorthand aliases (e.g. `/work/edubabu` -> `/work/edu-babu`,
// `/work/blendx` -> `/work/blend-x`).

export function dispatchOpenWorkSheet(workId: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<{ workId: string }>(OPEN_WORK_SHEET_EVENT, {
      detail: { workId },
    })
  );
}

// --- WORK COVERSHEET EVENT & QUERY CONTRACT (END) ---
