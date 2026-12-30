"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { CSSProperties, ReactNode } from "react";

export type TooltipPlacement = "bottom" | "top";
export type TooltipAlign = "center" | "start" | "end";

export interface TooltipProps {
  /** Visible micro-label shown on hover, keyboard focus, or touch tap. */
  label: string;
  /** Interactive trigger element (must carry its own `aria-label` or visible text). */
  children: ReactNode;
  /** Vertical placement relative to the trigger. Defaults to `"bottom"`. */
  placement?: TooltipPlacement;
  /** Preferred horizontal alignment relative to the trigger. Defaults to `"center"`. */
  align?: TooltipAlign;
  /** Optional controlled visibility override. */
  open?: boolean;
  /** Enable tap-to-toggle with outside-tap and Escape dismissal on touch/compact viewports. */
  touchToggle?: boolean;
  /** Expose `role="tooltip"` when trigger accessible name differs from `label`. */
  describe?: boolean;
  className?: string;
}

const VIEWPORT_EDGE_PAD_PX = 12;

/**
 * Shade-aware, fill-only custom tooltip (ADR-0004) replacing native HTML
 * `title` tooltips. Clamps horizontally within the viewport, supports
 * WCAG 1.4.13 hover/Escape dismissal, gates focus visibility to keyboard
 * `:focus-visible`, and handles touch tap-to-toggle without sticky `:hover`.
 */
export function Tooltip({
  label,
  children,
  placement = "bottom",
  align = "center",
  open,
  touchToggle = false,
  describe = false,
  className = "",
}: TooltipProps) {
  const tooltipId = useId();
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const bubbleRef = useRef<HTMLSpanElement>(null);
  const hasPositionedRef = useRef(false);
  const lastPointerTypeRef = useRef<string>("mouse");

  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touchOpen, setTouchOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const isControlled = open !== undefined;
  const isVisible = isControlled
    ? open
    : !dismissed && (hovered || focused || touchOpen);

  const isCompactOrTouch = useCallback(() => {
    return (
      lastPointerTypeRef.current !== "mouse" ||
      window.matchMedia("(hover: none)").matches ||
      window.matchMedia("(max-width: 1023px)").matches
    );
  }, []);

  useLayoutEffect(() => {
    const wrap = wrapperRef.current;
    const bubble = bubbleRef.current;
    if (!isVisible) {
      if (hasPositionedRef.current && bubble) {
        bubble.style.transform = "";
        hasPositionedRef.current = false;
      }
      return;
    }
    if (!wrap || !bubble) return;

    const wrapRect = wrap.getBoundingClientRect();
    const bubbleWidth = bubble.offsetWidth;
    const viewportWidth = window.innerWidth;

    let naturalLeft: number;
    if (align === "start") {
      naturalLeft = wrapRect.left;
    } else if (align === "end") {
      naturalLeft = wrapRect.right - bubbleWidth;
    } else {
      naturalLeft = wrapRect.left + wrapRect.width / 2 - bubbleWidth / 2;
    }

    const naturalRight = naturalLeft + bubbleWidth;
    let nextShift = 0;

    if (naturalLeft < VIEWPORT_EDGE_PAD_PX) {
      nextShift = VIEWPORT_EDGE_PAD_PX - naturalLeft;
    } else if (naturalRight > viewportWidth - VIEWPORT_EDGE_PAD_PX) {
      nextShift = viewportWidth - VIEWPORT_EDGE_PAD_PX - naturalRight;
    }

    bubble.style.transform = `translate3d(${nextShift}px, 0px, 0)`;
    hasPositionedRef.current = true;
  }, [isVisible, align, placement, label]);

  useEffect(() => {
    if (!isVisible || isControlled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setTouchOpen(false);
        setDismissed(true);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (touchOpen && !wrapperRef.current?.contains(e.target as Node)) {
        setTouchOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    if (touchOpen) {
      document.addEventListener("pointerdown", handlePointerDown);
    }

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [isVisible, isControlled, touchOpen]);

  const alignClasses =
    align === "start"
      ? "left-0"
      : align === "end"
        ? "right-0"
        : "left-1/2 -translate-x-1/2";

  const placementClasses =
    placement === "top" ? "bottom-full mb-2" : "top-full mt-2";

  const bubbleStyle: CSSProperties = {
    fontFamily: "var(--font-tech)",
    backgroundColor: "var(--theme-fg)",
    color: "var(--theme-bg)",
  };

  return (
    <span
      ref={wrapperRef}
      className={`relative inline-flex ${className}`.trim()}
      onPointerDown={(e) => {
        lastPointerTypeRef.current = e.pointerType;
      }}
      onMouseEnter={() => {
        if (lastPointerTypeRef.current !== "mouse") return;
        if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
          setDismissed(false);
          setHovered(true);
        }
      }}
      onMouseLeave={() => {
        setHovered(false);
        setDismissed(false);
      }}
      onFocusCapture={(e) => {
        const target = e.target as HTMLElement;
        if (
          lastPointerTypeRef.current === "mouse" &&
          target.matches(":focus-visible")
        ) {
          setDismissed(false);
          setFocused(true);
        }
      }}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setFocused(false);
          setDismissed(false);
        }
      }}
      onKeyDownCapture={() => {
        lastPointerTypeRef.current = "mouse";
      }}
      onClick={() => {
        if (!touchToggle || isControlled) return;
        if (!isCompactOrTouch()) return;
        setDismissed(false);
        setTouchOpen((prev) => !prev);
      }}
    >
      {children}
      <span
        ref={bubbleRef}
        id={describe ? tooltipId : undefined}
        role={describe ? "tooltip" : undefined}
        aria-hidden={describe ? !isVisible : "true"}
        className={`absolute z-30 w-max max-w-[calc(100vw-24px)] px-2.5 py-1 text-center text-[0.65rem] leading-tight tracking-[0.08em] uppercase transition-[opacity,transform] duration-150 ease-[var(--ease-calm)] motion-reduce:transition-none ${alignClasses} ${placementClasses} ${
          isVisible
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`.trim()}
        style={bubbleStyle}
      >
        {label}
      </span>
    </span>
  );
}
