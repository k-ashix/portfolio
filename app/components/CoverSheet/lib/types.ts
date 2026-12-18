import type { ReactNode, RefObject } from "react";

/** Edge from which CoverSheet slides into the viewport (opposite its trigger). */
export type CoverSheetDirection = "from-left" | "from-right";

export interface CoverSheetMedia {
  src?: string;
  alt?: string;
}

/**
 * Extensible section model for future scrollytelling content inside CoverSheet.
 * Any section with missing/empty required payload is omitted cleanly without
 * leaving dead space or throwing in production.
 */
export interface CoverSheetSection {
  id: string;
  kind: "media" | "prose" | "custom";
  /** Optional short label exposing this section in `CoverSheetRail`. */
  navLabel?: string;
  media?: CoverSheetMedia;
  body?: ReactNode;
}

export interface CoverSheetProps {
  /** Whether the CoverSheet is currently open. */
  isOpen: boolean;
  /** Called when the user closes via Close button, Escape, or top-overscroll. */
  onClose: () => void;
  /** Lateral reveal direction (opposite the Read More button's side). */
  direction: CoverSheetDirection;
  /** Accessible dialog label (e.g. project title). */
  title: string;
  /**
   * Optional scrollytelling sections for future project deep-dives.
   * Missing or incomplete sections are omitted cleanly (dev-only console.warn).
   */
  sections?: readonly CoverSheetSection[];
  /**
   * Called when the user reaches the bottom of CoverSheet and scrolls past
   * the deliberate overscroll threshold (to advance to the next project or section).
   */
  onOverscrollNext?: () => void;
  /**
   * Optional underlying host element (e.g. active Sheet's `[data-sheet-content]`)
   * to apply SheetStack-matched 16px horizontal drift and 0.25 dim while open.
   */
  underlyingElementRef?: RefObject<HTMLElement | null>;
  /** Optional custom scrollytelling canvas content. */
  children?: ReactNode;
}
