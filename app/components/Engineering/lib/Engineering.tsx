import type { ReactNode } from "react";
import { PaperTexture } from "@/app/components/ui/PaperTexture";
import { TitleBand } from "@/app/components/TitleBand";
import "./Engineering.css";

// --- PUBLIC TYPES ---

export interface EngineeringProps {
  /** Section heading rendered inside the embedded TitleBand. */
  title?: string;
  /** Optional stage content rendered inside the 1320px container. */
  children?: ReactNode;
  className?: string;
}

// --- PUBLIC TYPES (END) ---

export const DEFAULT_ENGINEERING_TITLE = "From Idea to Engineering";

/**
 * Full-height section below About with an embedded `TitleBand` and a
 * `min-h-dvh` stage matching `About`'s width, height, and surface rhythm.
 */
export function Engineering({
  title = DEFAULT_ENGINEERING_TITLE,
  children,
  className,
}: EngineeringProps) {
  return (
    <section
      id="engineering"
      aria-labelledby="engineering-heading"
      className={`engineering-section relative isolate w-full ${className ?? ""}`}
    >
      <PaperTexture />

      <TitleBand headingId="engineering-heading" text={title} />

      <div className="engineering-stage relative z-10 flex min-h-dvh w-full flex-col justify-center px-5 py-10 sm:px-8 sm:py-12">
        <div className="relative z-10 mx-auto flex w-full max-w-[1320px] flex-col gap-10 sm:gap-12">
          {children}
        </div>
      </div>
    </section>
  );
}
