import type { CoverSheetSection } from "@/app/components/CoverSheet";

type StorySectionsLoader = () => Promise<readonly CoverSheetSection[]>;

/**
 * Per-story lazy-loaded registry keyed by `storyId` (defaults to `workId`).
 * Each story file is split into its own chunk and fetched on demand when
 * hovered/focused or opened via "Read More".
 */
const STORY_LOADERS: Record<string, StorySectionsLoader> = {
  "edu-babu": () => import("./eduBabu").then((mod) => mod.EDU_BABU_SECTIONS),
  "blend-x": () => import("./blendX").then((mod) => mod.BLEND_X_SECTIONS),
  windhawk: () => import("./windhawk").then((mod) => mod.WINDHAWK_SECTIONS),
};

const storyCache = new Map<string, readonly CoverSheetSection[]>();
const inflightLoads = new Map<
  string,
  Promise<readonly CoverSheetSection[] | undefined>
>();

/** Returns whether a lazy story loader is registered for `storyId`. */
export function hasStory(storyId: string): boolean {
  return Object.prototype.hasOwnProperty.call(STORY_LOADERS, storyId);
}

/** Synchronously returns cached story sections if already loaded. */
export function getCachedStorySections(
  storyId: string
): readonly CoverSheetSection[] | undefined {
  return storyCache.get(storyId);
}

export async function loadStoryClosingFooter() {
  const mod = await import("./StoryLayout");
  return mod.StoryClosingFooter;
}

/**
 * Lazily loads, caches, and deduplicates the `CoverSheetSection[]` for a
 * given `storyId`. Unregistered stories resolve to `undefined`
 * (emitting a dev-only warning) without breaking production renders.
 */
export async function loadStorySections(
  storyId: string
): Promise<readonly CoverSheetSection[] | undefined> {
  const cached = storyCache.get(storyId);
  if (cached) return cached;

  const inflight = inflightLoads.get(storyId);
  if (inflight) return inflight;

  const loader = STORY_LOADERS[storyId];
  if (!loader) {
    if (process.env.NODE_ENV === "development") {
      console.warn(
        `[Engineering] No CoverSheet story registered for storyId "${storyId}". Rendering blank CoverSheet.`
      );
    }
    return undefined;
  }

  const promise = loader()
    .then((sections) => {
      storyCache.set(storyId, sections);
      inflightLoads.delete(storyId);
      return sections;
    })
    .catch((error) => {
      inflightLoads.delete(storyId);
      throw error;
    });

  inflightLoads.set(storyId, promise);
  return promise;
}
