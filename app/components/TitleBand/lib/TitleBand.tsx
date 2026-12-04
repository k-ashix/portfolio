import type { HTMLAttributes } from "react";
import {
  TextReveal,
  type TextRevealElement,
  type TextRevealSplitBy,
  type TextRevealTrigger,
} from "@/app/components/TextReveal";
import "./TitleBand.css";

// --- PUBLIC TYPES ---

export interface TitleBandProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** Heading copy rendered inside the full-width surface strip. */
  text: string;
  /** Semantic element rendered by TextReveal. Defaults to `"h2"`. */
  as?: TextRevealElement;
  /** Optional id for the heading wrapper (e.g., for `aria-labelledby`). */
  headingId?: string;
  /** TextReveal split unit. Defaults to `"auto"`. */
  splitBy?: TextRevealSplitBy;
  /** TextReveal playback trigger. Defaults to `"in-view"`. */
  trigger?: TextRevealTrigger;
  /** Extra classes applied to the inner TextReveal heading. */
  titleClassName?: string;
}

// --- PUBLIC TYPES (END) ---

/**
 * Full-width `var(--theme-surface)` section title strip with centered
 * scroll-revealed display typography.
 */
export function TitleBand({
  text,
  as = "h2",
  headingId,
  splitBy = "auto",
  trigger = "in-view",
  className,
  titleClassName,
  ...rest
}: TitleBandProps) {
  return (
    <div
      {...rest}
      className={`title-band relative z-10 flex w-full items-center justify-center px-5 py-2.5 sm:px-8 sm:py-3 ${className ?? ""}`}
    >
      <div id={headingId} className="relative z-10">
        <TextReveal
          as={as}
          text={text}
          splitBy={splitBy}
          trigger={trigger}
          className={`title-band-heading text-center ${titleClassName ?? ""}`}
        />
      </div>
    </div>
  );
}
