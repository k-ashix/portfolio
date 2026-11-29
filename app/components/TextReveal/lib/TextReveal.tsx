"use client";

import type { ElementType } from "react";
import { TEXT_REVEAL_DEFAULTS } from "./types";
import type { TextRevealProps } from "./types";
import { useTextReveal } from "./useTextReveal";
import "./textReveal.css";

/**
 * TextReveal — a data-driven, self-contained reveal.
 *
 * ```tsx
 * <TextReveal as="h2" text={headline} splitBy="auto" trigger="in-view" />
 * ```
 *
 * The component holds no copy and fetches nothing: the parent (Server
 * Component, route handler, CMS call) supplies the string and the component
 * splits it itself.
 *
 * Rendering is deliberately flat: one element (`as`) containing the text. No
 * wrapper divs, no clipping, no fixed heights. The only extra DOM is what GSAP
 * SplitText creates for the unit being animated, and it is removed on unmount,
 * on prop change and before every re-split.
 *
 * By default the reveal is scrubbed by the page scroll: it advances as the text
 * travels through the viewport and runs backwards when the reader scrolls back
 * up, so nothing plays out before the text is actually on screen.
 *
 * The reveal only touches colour and transform, so the final
 * layout is reserved before the animation starts and nothing shifts.
 */
export function TextReveal({
  text,
  as = TEXT_REVEAL_DEFAULTS.as,
  splitBy = TEXT_REVEAL_DEFAULTS.splitBy,
  trigger = TEXT_REVEAL_DEFAULTS.trigger,
  className,
}: TextRevealProps) {
  const rootRef = useTextReveal({ text, splitBy, trigger });

  // Intrinsic elements share no ref type, so the tag is widened for JSX.
  const Tag = as as ElementType;

  return (
    <Tag
      ref={rootRef}
      // A new string means a new element: it gives the hook a clean node to
      // split instead of making React and SplitText fight over the same
      // children. The old node is unmounted and its split reverted by cleanup.
      key={text}
      className={className ? `textReveal ${className}` : "textReveal"}
    >
      {text}
    </Tag>
  );
}
