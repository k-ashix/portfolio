import type { ReactNode } from "react";
import { MediaFrame } from "@/app/components/MediaFrame";
import { PaperTexture } from "@/app/components/ui/PaperTexture";
import { TitleBand } from "@/app/components/TitleBand";
import { EngineeringMotion } from "./EngineeringMotion";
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
  /** Optional additional stage content rendered below the first-screen lockup. */
  children?: ReactNode;
  className?: string;
}

// --- PUBLIC TYPES (END) ---

export const DEFAULT_ENGINEERING_TITLE = "From Idea to Engineering";
export const DEFAULT_ENGINEERING_EYEBROW =
  "IDEATE. THOUGHT. CONTRIBUTE INTO THE WORLD";

/**
 * Full-height section below About with an embedded `TitleBand` and a
 * `min-h-dvh` stage featuring the typographic lockup and sharp `MediaFrame`.
 */
export function Engineering({
  title = DEFAULT_ENGINEERING_TITLE,
  eyebrow = DEFAULT_ENGINEERING_EYEBROW,
  media,
  children,
  className,
}: EngineeringProps) {
  return (
    <EngineeringMotion
      id="engineering"
      ariaLabelledBy="engineering-heading"
      className={`engineering-section relative isolate w-full ${className ?? ""}`}
    >
      <PaperTexture />

      <TitleBand headingId="engineering-heading" text={title} />

      <div className="engineering-stage relative z-10 flex min-h-dvh w-full flex-col justify-center px-5 pt-4 pb-40 sm:px-8 sm:pt-6 sm:pb-48 md:px-10 md:pt-8 md:pb-56 lg:pb-72">
        <div className="relative z-10 mx-auto flex w-full max-w-[1320px] xl:max-w-[1400px] flex-col gap-6 sm:gap-8 lg:gap-10">
          <p className="engineering-eyebrow m-0 self-start lg:self-end lg:text-right">
            {eyebrow}
          </p>

          <div className="grid grid-cols-1 items-center gap-8 sm:gap-10 md:gap-12 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-12 xl:gap-16">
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
            />
          </div>

          {children && (
            <div className="flex w-full flex-col gap-10 sm:gap-12">
              {children}
            </div>
          )}
        </div>
      </div>
    </EngineeringMotion>
  );
}
