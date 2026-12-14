"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PixelButton } from "@/app/components/Button";
import type { CoverSheetSection } from "@/app/components/CoverSheet";
import {
  CoverSheet,
  type CoverSheetDirection,
} from "@/app/components/CoverSheet";
import { useSmoothScroll } from "@/app/components/ui/SmoothScroll";
import { getCachedStorySections, hasStory, loadStorySections } from "./stories";
import { StoryClosingFooter } from "./stories/StoryLayout";
import { WORK_LINKS } from "./workLinks";
import { WorkLinkIconRow } from "./WorkLinkIcons";

export interface EngineeringReadMoreProps {
  workId: string;
  /** Optional story identifier in `STORY_LOADERS`; defaults to `workId`. */
  storyId?: string;
  workTitle: string;
  label: string;
  href?: string;
  /** Opposite edge from where the Read More button sits on desktop. */
  direction: CoverSheetDirection;
}

/**
 * Client trigger + CoverSheet host for an `EngineeringProjectSheet`.
 * Keeps `EngineeringProjectSheet` itself an RSC while owning the interactive
 * lateral sheet state and index-based next-project / post-stack scroll handoff.
 */
export function EngineeringReadMore({
  workId,
  storyId,
  workTitle,
  label,
  href,
  direction,
}: EngineeringReadMoreProps) {
  const resolvedStoryId = storyId ?? workId;
  const [isOpen, setIsOpen] = useState(false);
  const [sections, setSections] = useState<
    readonly CoverSheetSection[] | undefined
  >(() => (!href ? getCachedStorySections(resolvedStoryId) : undefined));
  const anchorRef = useRef<HTMLDivElement>(null);
  const underlyingRef = useRef<HTMLElement | null>(null);
  const pendingScrollTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const { scrollTo } = useSmoothScroll();

  useEffect(() => {
    mountedRef.current = true;
    underlyingRef.current =
      anchorRef.current?.closest<HTMLElement>("[data-sheet-content]") ?? null;

    return () => {
      mountedRef.current = false;
      if (pendingScrollTimerRef.current !== null) {
        window.clearTimeout(pendingScrollTimerRef.current);
      }
    };
  }, []);

  const ensureStoryLoaded = useCallback(async () => {
    if (href) return undefined;
    const cached = getCachedStorySections(resolvedStoryId);
    if (cached) {
      setSections(cached);
      return cached;
    }
    const loaded = await loadStorySections(resolvedStoryId);
    if (mountedRef.current && loaded) {
      setSections(loaded);
    }
    return loaded;
  }, [href, resolvedStoryId]);

  const handlePrefetch = useCallback(() => {
    if (href || !hasStory(resolvedStoryId)) return;
    void ensureStoryLoaded();
  }, [href, resolvedStoryId, ensureStoryLoaded]);

  const handleOpen = useCallback(() => {
    if (href) return;
    const cached = getCachedStorySections(resolvedStoryId);
    if (cached) {
      setSections(cached);
      setIsOpen(true);
      return;
    }
    void ensureStoryLoaded().finally(() => {
      if (mountedRef.current) {
        setIsOpen(true);
      }
    });
  }, [href, resolvedStoryId, ensureStoryLoaded]);

  const handleClose = useCallback(() => {
    setIsOpen(false);
  }, []);

  const handleOverscrollNext = useCallback(() => {
    const currentSlot =
      anchorRef.current?.closest<HTMLElement>("[data-sheet-slot]") ?? null;
    const stackRoot = currentSlot?.closest<HTMLElement>(".sheet-stack") ?? null;

    let nextTarget: HTMLElement | null = null;
    if (currentSlot && stackRoot) {
      const slots = Array.from(
        stackRoot.querySelectorAll<HTMLElement>("[data-sheet-slot]")
      );
      const currentIndex = slots.indexOf(currentSlot);

      // Advance to the next project Sheet by index; if this is the last
      // project in the stack, fall through to the section after Engineering (e.g. Footer).
      if (currentIndex >= 0 && currentIndex + 1 < slots.length) {
        nextTarget = slots[currentIndex + 1];
      } else {
        const hostSection = stackRoot.closest("section");
        const following = hostSection?.nextElementSibling;
        if (following instanceof HTMLElement) {
          nextTarget = following;
        }
      }
    }

    setIsOpen(false);

    if (nextTarget) {
      if (pendingScrollTimerRef.current !== null) {
        window.clearTimeout(pendingScrollTimerRef.current);
      }
      // Wait until CoverSheet clears halfway smoothly (~330ms) before gliding
      // the underlying page to the next project sheet or post-stack section.
      pendingScrollTimerRef.current = window.setTimeout(() => {
        scrollTo(nextTarget, { duration: 1.05 });
      }, 330);
    }
  }, [scrollTo]);

  const resolvedSections = useMemo(() => {
    if (!sections || sections.length === 0) return sections;
    if (sections.some((section) => section.id === "closing-cta")) {
      return sections;
    }
    return [
      ...sections,
      {
        id: "closing-cta",
        kind: "custom" as const,
        body: (
          <StoryClosingFooter
            projectTitle={workTitle}
            projectLinks={WORK_LINKS[workId] ?? []}
          />
        ),
      },
    ];
  }, [sections, workId, workTitle]);

  return (
    <div
      ref={anchorRef}
      className="flex flex-wrap items-center gap-4 pt-2 sm:gap-5"
      onMouseEnter={handlePrefetch}
      onFocus={handlePrefetch}
    >
      <PixelButton
        label={label}
        href={href}
        onClick={!href ? handleOpen : undefined}
      />

      {/* Keep 24px 1:1 with WorkLinkIcon viewBox so SheetStack GPU layers never resample */}
      <WorkLinkIconRow
        links={WORK_LINKS[workId]}
        workTitle={workTitle}
        showDivider={false}
        iconSize={24}
        linkClassName="text-[var(--theme-fg)]"
      />

      {!href && (
        <CoverSheet
          key={resolvedStoryId}
          isOpen={isOpen}
          onClose={handleClose}
          direction={direction}
          title={workTitle}
          sections={resolvedSections}
          onOverscrollNext={handleOverscrollNext}
          underlyingElementRef={underlyingRef}
        />
      )}
    </div>
  );
}
