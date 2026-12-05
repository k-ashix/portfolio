import type { CoverSheetSection } from "./types";

/**
 * Filters optional CoverSheet sections so missing assets (e.g. an image
 * without `src` or an empty prose/custom block) never create dead space or
 * runtime errors in production.
 *
 * In development (`NODE_ENV === "development"`), skipped sections emit a
 * `console.warn` so missing media or content is caught early without
 * breaking the editorial layout.
 */
export function filterValidSections(
  sections: readonly CoverSheetSection[] | undefined,
  contextLabel: string
): CoverSheetSection[] {
  if (!sections || sections.length === 0) return [];

  const valid: CoverSheetSection[] = [];

  for (const section of sections) {
    if (section.kind === "media") {
      const hasSrc = Boolean(section.media?.src?.trim());
      if (!hasSrc) {
        if (process.env.NODE_ENV === "development") {
          console.warn(
            `[CoverSheet:${contextLabel}] Omitted media section "${section.id}" because media.src is missing.`
          );
        }
        continue;
      }
      valid.push(section);
      continue;
    }

    if (section.body == null || section.body === "") {
      if (process.env.NODE_ENV === "development") {
        console.warn(
          `[CoverSheet:${contextLabel}] Omitted ${section.kind} section "${section.id}" because body is empty.`
        );
      }
      continue;
    }

    valid.push(section);
  }

  return valid;
}
