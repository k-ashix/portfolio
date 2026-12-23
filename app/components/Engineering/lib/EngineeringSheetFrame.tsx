import type { ReactNode } from "react";

export const ENGINEERING_STAGE_CLASS =
  "engineering-stage relative z-10 flex w-full flex-col justify-center px-5 py-12 sm:px-8 sm:py-16 md:px-10 md:py-20 lg:min-h-svh lg:py-16";

export const ENGINEERING_CONTAINER_CLASS =
  "relative z-10 mx-auto flex w-full max-w-[1320px] flex-col gap-6 sm:gap-8 lg:gap-10 xl:max-w-[1400px]";

export const ENGINEERING_SPLIT_GRID_CLASS =
  "grid w-full grid-cols-1 items-center gap-8 sm:gap-10 md:gap-12 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-12 xl:gap-16";

export interface EngineeringSheetFrameProps {
  /** Semantic element (`div` for intro sheet, `article` for project sheets). */
  as?: "div" | "article";
  /** Optional control slot anchored at the top of the stage above the centered container. */
  topSlot?: ReactNode;
  children: ReactNode;
}

/**
 * Shared responsive stage wrapper for every Engineering sheet, matching About's
 * horizontal padding, container max-width (`1320px` -> `1400px` at `xl`), and
 * `lg` split-grid breakpoints so future sheets stay visually aligned.
 */
export function EngineeringSheetFrame({
  as: Tag = "div",
  topSlot,
  children,
}: EngineeringSheetFrameProps) {
  return (
    <Tag className={ENGINEERING_STAGE_CLASS}>
      {topSlot && (
        <div className="relative z-20 mb-6 hidden w-full justify-center md:flex lg:pointer-events-none lg:absolute lg:inset-x-0 lg:top-10 lg:mb-0">
          <div className="lg:pointer-events-auto">{topSlot}</div>
        </div>
      )}
      <div className={ENGINEERING_CONTAINER_CLASS}>{children}</div>
    </Tag>
  );
}
