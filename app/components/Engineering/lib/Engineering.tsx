import type { ReactNode } from "react";
import { MediaFrame } from "@/app/components/MediaFrame";
import { PaperTexture } from "@/app/components/ui/PaperTexture";
import { SheetStack, type SheetItem } from "@/app/components/SheetStack";
import { TitleBand } from "@/app/components/TitleBand";
import { EngineeringMotion } from "./EngineeringMotion";
import { EngineeringProjectSheet } from "./EngineeringProjectSheet";
import {
  ENGINEERING_SPLIT_GRID_CLASS,
  EngineeringSheetFrame,
} from "./EngineeringSheetFrame";
import { ENGINEERING_PROJECTS, type EngineeringProject } from "./projects";
import "./Engineering.css";

// --- PUBLIC TYPES ---

export interface EngineeringMedia {
  src: string;
  alt: string;
}

export interface EngineeringProps {
  /** Section heading rendered inside the embedded TitleBand. */
  title?: string;
  /** Top-right monospace filler eyebrow inside the stage. */
  eyebrow?: string;
  /** Optional media for the right-hand frame; renders a sharp skeleton when omitted. */
  media?: EngineeringMedia;
  /** Ordered list of engineering projects stacked below the intro sheet. */
  projects?: readonly EngineeringProject[];
  /** Optional additional stage content rendered below the sheet stack. */
  children?: ReactNode;
  className?: string;
}

// --- PUBLIC TYPES (END) ---

export const DEFAULT_ENGINEERING_TITLE = "From Idea to Engineering";
export const DEFAULT_ENGINEERING_EYEBROW =
  "IDEATE. THOUGHT. CONTRIBUTE INTO THE WORLD";

/**
 * Full-height section below About with an embedded `TitleBand` and a
 * `SheetStack` layering the intro stage underneath each project sheet.
 */
export function Engineering({
  title = DEFAULT_ENGINEERING_TITLE,
  eyebrow = DEFAULT_ENGINEERING_EYEBROW,
  media,
  projects = ENGINEERING_PROJECTS,
  children,
  className,
}: EngineeringProps) {
  const introSheet: SheetItem = {
    id: "engineering-intro",
    content: (
      <EngineeringSheetFrame>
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
    ),
  };

  const projectSheets: SheetItem[] = projects.map((project) => ({
    id: project.id,
    content: <EngineeringProjectSheet project={project} />,
  }));

  return (
    <EngineeringMotion
      id="engineering"
      ariaLabelledBy="engineering-heading"
      className={`engineering-section relative isolate w-full ${className ?? ""}`}
    >
      <PaperTexture />

      <TitleBand headingId="engineering-heading" text={title} />

      {/* Navbar is suppressed across the entire stack; add new projects to `projects`
          and append any post-Engineering sections in `app/page.tsx` below <Engineering />. */}
      <SheetStack sheets={[introSheet, ...projectSheets]} />

      {children && (
        <div className="relative z-10 mx-auto flex w-full max-w-[1320px] flex-col gap-10 px-5 pb-16 sm:gap-12 sm:px-8 md:px-10 xl:max-w-[1400px]">
          {children}
        </div>
      )}
    </EngineeringMotion>
  );
}
