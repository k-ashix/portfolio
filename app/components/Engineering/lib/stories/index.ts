import type { CoverSheetSection } from "@/app/components/CoverSheet";
import { EDU_BABU_SECTIONS } from "./eduBabu";

const PROJECT_STORY_REGISTRY: Record<string, readonly CoverSheetSection[]> = {
  "edu-babu": EDU_BABU_SECTIONS,
};

/**
 * Resolves the optional `CoverSheetSection[]` for a given `EngineeringProject.id`.
 * Projects without a registered story return `undefined` (emitting a dev-only
 * warning) so CoverSheet renders cleanly without dead space or production errors.
 */
export function getProjectStorySections(
  projectId: string
): readonly CoverSheetSection[] | undefined {
  const sections = PROJECT_STORY_REGISTRY[projectId];
  if (!sections && process.env.NODE_ENV === "development") {
    console.warn(
      `[Engineering] No CoverSheet story registered for project "${projectId}". Rendering blank CoverSheet.`
    );
  }
  return sections;
}
