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
 * landing via `?work=` or non-footer/showcase hashes (also pre-applied in
 * `<head>` on initial load). On `#contact`/`#showcase`, remaining offscreen
 * fonts activate strictly on active scroll/navigation intent so above-fold
 * sections (`#engineering`) never swap or shift during idle inspection. Clean
 * `/` (`y = 0`) and `/about` footer serif use scroll/intent or 2.2s post-load.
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
    const needsImmediate =
      window.location.search.includes("work=") ||
      (hash.length > 0 && !isScopedFragment);

    if (needsImmediate) {
      activate();
      return;
    }

    let active = true;
    let timerId: number | null = null;
    let rafId: number | null = null;
    let cancelIntent: () => void = () => {};

    const scheduleFallback = () => {
      if (!active || timerId !== null) return;
      timerId = window.setTimeout(applyOnce, 2200);
    };

    function applyOnce() {
      if (!active) return;
      active = false;
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      window.removeEventListener("load", scheduleFallback);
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

      if (document.readyState === "complete") {
        scheduleFallback();
      } else {
        window.addEventListener("load", scheduleFallback, { once: true });
      }
    }

    return () => {
      active = false;
      window.removeEventListener("fonts:activate-mobilenav", activateMobileNav);
      cancelIntent();
      window.removeEventListener("load", scheduleFallback);
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [classNames, mobileNavClassNames]);

  return null;
}
