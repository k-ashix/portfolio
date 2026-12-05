"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PixelButton } from "@/app/components/Button";
import {
  CoverSheet,
  type CoverSheetDirection,
} from "@/app/components/CoverSheet";
import { useSmoothScroll } from "@/app/components/ui/SmoothScroll";
import { getProjectStorySections } from "./stories";

export interface EngineeringReadMoreProps {
  projectId: string;
  projectTitle: string;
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
  projectId,
  projectTitle,
  label,
  href,
  direction,
}: EngineeringReadMoreProps) {
  const [isOpen, setIsOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);
  const underlyingRef = useRef<HTMLElement | null>(null);
  const pendingScrollTimerRef = useRef<number | null>(null);
  const { scrollTo } = useSmoothScroll();
  const sections = !href ? getProjectStorySections(projectId) : undefined;

  useEffect(() => {
    underlyingRef.current =
      anchorRef.current?.closest<HTMLElement>("[data-sheet-content]") ?? null;

    return () => {
      if (pendingScrollTimerRef.current !== null) {
        window.clearTimeout(pendingScrollTimerRef.current);
      }
    };
  }, []);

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
      // Wait until CoverSheet clears halfway smoothly (~280ms) before gliding
      // the underlying page to the next project sheet or post-stack section.
      pendingScrollTimerRef.current = window.setTimeout(() => {
        scrollTo(nextTarget, { duration: 0.9 });
      }, 280);
    }
  }, [scrollTo]);

  return (
    <div ref={anchorRef} className="pt-2">
      <PixelButton
        label={label}
        href={href}
        onClick={!href ? () => setIsOpen(true) : undefined}
      />

      {!href && (
        <CoverSheet
          key={projectId}
          isOpen={isOpen}
          onClose={handleClose}
          direction={direction}
          title={projectTitle}
          sections={sections}
          onOverscrollNext={handleOverscrollNext}
          underlyingElementRef={underlyingRef}
        />
      )}
    </div>
  );
}
