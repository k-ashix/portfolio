"use client";

import {
  Suspense,
  lazy,
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from "react";
import { PixelButton } from "@/app/components/Button";
import type {
  CoverSheetDirection,
  CoverSheetSection,
} from "@/app/components/CoverSheet";
import { useSmoothScroll } from "@/app/components/ui/SmoothScroll";
import {
  getCachedStorySections,
  hasStory,
  loadStoryClosingFooter,
  loadStorySections,
} from "./stories";
import type { StoryClosingFooterProps } from "./stories/StoryLayout";
import { WORK_LINKS } from "./workLinks";
import { WorkLinkIconRow } from "./WorkLinkIcons";
import { OPEN_WORK_SHEET_EVENT, WORK_QUERY_PARAM } from "./workSheetEvent";

const LazyCoverSheet = lazy(() =>
  import("@/app/components/CoverSheet").then((mod) => ({
    default: mod.CoverSheet,
  }))
);

type ClosingFooterComponent = ComponentType<StoryClosingFooterProps>;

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
 * Keeps `EngineeringProjectSheet` itself an RSC while lazy-loading both
 * `CoverSheet` and the story bundle only on interaction/hover.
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
  const [hasMountedSheet, setHasMountedSheet] = useState(false);
  const [ClosingFooter, setClosingFooter] =
    useState<ClosingFooterComponent | null>(null);
  const [sections, setSections] = useState<
    readonly CoverSheetSection[] | undefined
  >(() => (!href ? getCachedStorySections(resolvedStoryId) : undefined));
  const anchorRef = useRef<HTMLDivElement>(null);
  const underlyingRef = useRef<HTMLElement | null>(null);
  const pendingScrollTimerRef = useRef<number | null>(null);
  const openRequestIdRef = useRef(0);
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
    const [loaded, FooterComp] = await Promise.all([
      cached ? Promise.resolve(cached) : loadStorySections(resolvedStoryId),
      ClosingFooter ? Promise.resolve(ClosingFooter) : loadStoryClosingFooter(),
    ]);
    if (mountedRef.current) {
      if (loaded) setSections(loaded);
      if (FooterComp && !ClosingFooter) setClosingFooter(() => FooterComp);
    }
    return loaded;
  }, [href, resolvedStoryId, ClosingFooter]);

  const handlePrefetch = useCallback(() => {
    if (href) return;
    void import("@/app/components/CoverSheet");
    if (hasStory(resolvedStoryId)) {
      void ensureStoryLoaded();
    }
  }, [href, resolvedStoryId, ensureStoryLoaded]);

  const syncWorkQueryParam = useCallback(
    (active: boolean) => {
      if (typeof window === "undefined") return;
      const url = new URL(window.location.href);
      if (active) {
        url.searchParams.set(WORK_QUERY_PARAM, workId);
      } else if (url.searchParams.get(WORK_QUERY_PARAM) === workId) {
        url.searchParams.delete(WORK_QUERY_PARAM);
      } else {
        return;
      }
      window.history.replaceState(
        null,
        "",
        `${url.pathname}${url.search}${url.hash}`
      );
    },
    [workId]
  );

  const handleOpen = useCallback(() => {
    if (href) return;
    const requestId = ++openRequestIdRef.current;
    setHasMountedSheet(true);
    syncWorkQueryParam(true);
    const cached = getCachedStorySections(resolvedStoryId);
    if (cached && ClosingFooter) {
      setSections(cached);
      setIsOpen(true);
      return;
    }
    void ensureStoryLoaded().finally(() => {
      if (mountedRef.current && openRequestIdRef.current === requestId) {
        setIsOpen(true);
      }
    });
  }, [
    href,
    resolvedStoryId,
    ClosingFooter,
    ensureStoryLoaded,
    syncWorkQueryParam,
  ]);

  const handleClose = useCallback(() => {
    openRequestIdRef.current += 1;
    syncWorkQueryParam(false);
    setIsOpen(false);
  }, [syncWorkQueryParam]);

  useEffect(() => {
    if (href) return;

    let cancelled = false;
    let openRafId: number | null = null;
    let openTimerId: number | null = null;

    const urlWorkId = new URLSearchParams(window.location.search).get(
      WORK_QUERY_PARAM
    );
    if (urlWorkId === workId) {
      // Yield past initial root hydration & first paint so /?work=<slug> does
      // not merge CoverSheet + story hydration into a single Long Task.
      openRafId = window.requestAnimationFrame(() => {
        openRafId = null;
        if (cancelled) return;
        openTimerId = window.setTimeout(() => {
          openTimerId = null;
          if (cancelled) return;
          startTransition(() => {
            handleOpen();
          });
        }, 0);
      });
    }

    const onOpenRequest = (event: Event) => {
      const detail = (event as CustomEvent<{ workId?: string }>).detail;
      if (!detail?.workId) return;
      if (detail.workId === workId) {
        handleOpen();
      } else {
        openRequestIdRef.current += 1;
        setIsOpen(false);
      }
    };

    window.addEventListener(OPEN_WORK_SHEET_EVENT, onOpenRequest);
    return () => {
      cancelled = true;
      if (openRafId !== null) {
        window.cancelAnimationFrame(openRafId);
      }
      if (openTimerId !== null) {
        window.clearTimeout(openTimerId);
      }
      window.removeEventListener(OPEN_WORK_SHEET_EVENT, onOpenRequest);
    };
  }, [href, workId, handleOpen]);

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
    } else {
      const currentCard =
        anchorRef.current?.closest<HTMLElement>("[data-grid-card]") ?? null;
      const hostSection = anchorRef.current?.closest("section") ?? null;
      if (currentCard && hostSection) {
        const cards = Array.from(
          hostSection.querySelectorAll<HTMLElement>("[data-grid-card]")
        );
        const currentIndex = cards.indexOf(currentCard);
        if (currentIndex >= 0 && currentIndex + 1 < cards.length) {
          nextTarget = cards[currentIndex + 1];
        } else if (hostSection.nextElementSibling instanceof HTMLElement) {
          nextTarget = hostSection.nextElementSibling;
        }
      }
    }

    openRequestIdRef.current += 1;
    syncWorkQueryParam(false);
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
    if (!sections || sections.length === 0 || !ClosingFooter) return sections;
    if (sections.some((section) => section.id === "closing-cta")) {
      return sections;
    }
    return [
      ...sections,
      {
        id: "closing-cta",
        kind: "custom" as const,
        body: (
          <ClosingFooter
            projectTitle={workTitle}
            projectLinks={WORK_LINKS[workId] ?? []}
          />
        ),
      },
    ];
  }, [sections, ClosingFooter, workId, workTitle]);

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

      {!href && hasMountedSheet && (
        <Suspense fallback={null}>
          <LazyCoverSheet
            key={resolvedStoryId}
            isOpen={isOpen}
            onClose={handleClose}
            direction={direction}
            title={workTitle}
            sections={resolvedSections}
            onOverscrollNext={handleOverscrollNext}
            underlyingElementRef={underlyingRef}
          />
        </Suspense>
      )}
    </div>
  );
}
