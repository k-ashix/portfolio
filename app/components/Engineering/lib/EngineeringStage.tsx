"use client";

import { useEffect, useState, type ReactNode } from "react";
import { MediaFrame } from "@/app/components/MediaFrame";
import { SheetStack, type SheetItem } from "@/app/components/SheetStack";
import { SwitchView, type SwitchViewMode } from "@/app/components/SwitchView";
import { TitleBand } from "@/app/components/TitleBand";
import { EngineeringLayoutGrid } from "./EngineeringLayoutGrid";
import { EngineeringMotion } from "./EngineeringMotion";
import { EngineeringProjectSheet } from "./EngineeringProjectSheet";
import {
  ENGINEERING_SPLIT_GRID_CLASS,
  EngineeringSheetFrame,
} from "./EngineeringSheetFrame";
import type { EngineeringMedia } from "./Engineering";
import type { EngineeringProject } from "./projects";

export interface EngineeringStageProps {
  title: string;
  eyebrow: string;
  media?: EngineeringMedia;
  projects: readonly EngineeringProject[];
  children?: ReactNode;
  className?: string;
}

/**
 * Client view-mode coordinator for Engineering: defaults to `"grid"` on SSR
 * and initial hydration across all viewports (with `<768px` styled responsively
 * as stacked sheets via CSS to avoid hydration-time DOM replacement), while
 * letting `>=768px` users switch freely between `grid` and `sheet` modes.
 */
export function EngineeringStage({
  title,
  eyebrow,
  media,
  projects,
  children,
  className,
}: EngineeringStageProps) {
  const [viewMode, setViewMode] = useState<SwitchViewMode>("grid");

  // Only reset `"sheet"` back to `"grid"` if a `>=768px` user resizes below
  // 768px where `SwitchView` is hidden; never mutate on initial mount.
  useEffect(() => {
    const mobileQuery = window.matchMedia("(max-width: 767px)");
    const handleMobileChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setViewMode((current) => (current === "grid" ? current : "grid"));
      }
    };

    mobileQuery.addEventListener("change", handleMobileChange);
    return () => {
      mobileQuery.removeEventListener("change", handleMobileChange);
    };
  }, []);

  const handleViewModeChange = (mode: SwitchViewMode) => {
    setViewMode(mode);
  };

  const introContent = (
    <EngineeringSheetFrame
      topSlot={<SwitchView value={viewMode} onChange={handleViewModeChange} />}
    >
      <p className="engineering-eyebrow m-0 self-start lg:self-end lg:text-right">
        {eyebrow}
      </p>

      <div className={ENGINEERING_SPLIT_GRID_CLASS}>
        <div data-engineering-copy="" className="flex flex-col gap-1 sm:gap-2">
          <p
            data-engineering-headline-line=""
            data-headline-ink="muted"
            className="engineering-lead-italic m-0"
          >
            Ideas are a start.
          </p>
          <p
            data-engineering-headline-line=""
            data-headline-ink="fg"
            className="engineering-headline m-0"
          >
            This is the work
            <span data-headline-ink="accent" className="engineering-work-dot">
              .
            </span>
          </p>
        </div>

        <MediaFrame
          src={media?.src}
          alt={media?.alt}
          sizes="(min-width: 1024px) 44vw, 90vw"
          seam
        />
      </div>
    </EngineeringSheetFrame>
  );

  const introSheet: SheetItem = {
    id: "engineering-intro",
    content: introContent,
  };

  const projectSheets: SheetItem[] = projects.map((project) => ({
    id: project.id,
    content: <EngineeringProjectSheet project={project} />,
  }));

  return (
    <EngineeringMotion
      id="engineering"
      ariaLabelledBy="engineering-heading"
      viewMode={viewMode}
      className={`engineering-section relative isolate w-full ${className ?? ""}`}
    >
      <TitleBand headingId="engineering-heading" text={title} />

      {viewMode === "sheet" ? (
        /* Navbar is suppressed across the entire stack; add new projects to `projects`
           and append any post-Engineering sections in `app/page.tsx` below <Engineering />. */
        <SheetStack sheets={[introSheet, ...projectSheets]} />
      ) : (
        <>
          {introContent}
          <EngineeringLayoutGrid projects={projects} />
        </>
      )}

      {children && (
        <div className="relative z-10 mx-auto flex w-full max-w-[1320px] flex-col gap-10 px-5 pb-16 sm:gap-12 sm:px-8 md:px-10 xl:max-w-[1400px]">
          {children}
        </div>
      )}
    </EngineeringMotion>
  );
}
