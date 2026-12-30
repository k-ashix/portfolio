"use client";

import { useLayoutEffect } from "react";
import { onFirstScrollOrIntent } from "@/app/lib/idle-preload";

interface DeferredFontsProps {
  classNames: string;
  mobileNavClassNames?: string;
}

const NAVIGATION_KEYS = new Set([
  "ArrowDown",
  "ArrowUp",
  "PageDown",
  "PageUp",
  "Home",
  "End",
  " ",
  "Spacebar",
]);

/**
 * Attaches non-critical font CSS variable classes to `<html>` immediately when
 * landing via non-footer/showcase hashes (also pre-applied in `<head>` on
 * initial load). `?work=` deep links activate one frame after paint so the
 * Hero portrait wins LCP while `CoverSheet` still gets its fonts. Clean `/`
 * (`y = 0`), `/about` footer serif, and `#contact`/`#showcase` activate
 * strictly on scroll/navigation intent so no fixed timer fires inside Slow 4G
 * mobile Lighthouse traces.
 */
export function DeferredFonts({
  classNames,
  mobileNavClassNames,
}: DeferredFontsProps) {
  useLayoutEffect(() => {
    const tokens = classNames.split(/\s+/).filter(Boolean);
    const mobileNavTokens = mobileNavClassNames
      ? mobileNavClassNames.split(/\s+/).filter(Boolean)
      : [];
    if (tokens.length === 0 && mobileNavTokens.length === 0) return;

    const root = document.documentElement;
    const activate = () => {
      for (const token of tokens) {
        root.classList.add(token);
      }
    };

    const activateMobileNav = () => {
      for (const token of mobileNavTokens) {
        root.classList.add(token);
      }
    };

    if (mobileNavTokens.length > 0) {
      window.addEventListener("fonts:activate-mobilenav", activateMobileNav, {
        once: true,
      });
    }

    const hash = window.location.hash;
    const isScopedFragment = hash === "#contact" || hash === "#showcase";
    const isWorkDeepLink = window.location.search.includes("work=");
    const needsImmediate = hash.length > 0 && !isScopedFragment;

    if (needsImmediate) {
      activate();
      return;
    }

    if (isWorkDeepLink) {
      let workTimerId: number | null = null;
      const workRafId = window.requestAnimationFrame(() => {
        workTimerId = window.setTimeout(activate, 0);
      });
      return () => {
        window.cancelAnimationFrame(workRafId);
        if (workTimerId !== null) {
          window.clearTimeout(workTimerId);
        }
        window.removeEventListener(
          "fonts:activate-mobilenav",
          activateMobileNav
        );
      };
    }

    let active = true;
    let rafId: number | null = null;
    let cancelIntent: () => void = () => {};

    function applyOnce() {
      if (!active) return;
      active = false;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      cancelIntent();
      activate();
    }

    if (isScopedFragment) {
      let anchorScrollY = 0;

      const onScroll = () => {
        if (Math.abs(window.scrollY - anchorScrollY) > 4) {
          applyOnce();
        }
      };

      const onKeyDown = (event: KeyboardEvent) => {
        if (NAVIGATION_KEYS.has(event.key)) {
          applyOnce();
        }
      };

      window.addEventListener("wheel", applyOnce, {
        once: true,
        passive: true,
      });
      window.addEventListener("touchmove", applyOnce, {
        once: true,
        passive: true,
      });
      window.addEventListener("keydown", onKeyDown, { passive: true });

      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        if (!active) return;
        anchorScrollY = window.scrollY;
        window.addEventListener("scroll", onScroll, { passive: true });
      });

      cancelIntent = () => {
        window.removeEventListener("wheel", applyOnce);
        window.removeEventListener("touchmove", applyOnce);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("scroll", onScroll);
      };
    } else {
      cancelIntent = onFirstScrollOrIntent(applyOnce);
    }

    return () => {
      active = false;
      window.removeEventListener("fonts:activate-mobilenav", activateMobileNav);
      cancelIntent();
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [classNames, mobileNavClassNames]);

  return null;
}
