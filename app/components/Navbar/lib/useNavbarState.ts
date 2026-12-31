"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { notifyAboutExited } from "@/app/lib/about-route-transition";

const TOP_REVEAL_THRESHOLD = 24;
const HIDE_SCROLL_THRESHOLD = 64;
const SCROLL_DELTA_THRESHOLD = 4;
const DESKTOP_HIDE_SCROLL_THRESHOLD = 96;
const DESKTOP_HIDE_DISTANCE = 36;
const DESKTOP_REVEAL_DISTANCE = 24;
const HOVER_OPEN_DELAY_MS = 70;
const HOVER_CLOSE_DELAY_MS = 110;

export function useNavbarState(pathname: string) {
  const isAboutRoute = pathname === "/about";
  const isComponentRoute = pathname === "/component";
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [isHoverPreview, setIsHoverPreview] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrollHidden, setIsScrollHidden] = useState(false);
  const [isDesktopScrollHidden, setIsDesktopScrollHidden] = useState(false);
  const [isFocusWithin, setIsFocusWithin] = useState(false);
  const [isHoverWithin, setIsHoverWithin] = useState(false);
  const [hasScrolledPastHero, setHasScrolledPastHero] = useState(false);
  const [isNavbarSuppressed, setIsNavbarSuppressed] = useState(false);

  const navbarRef = useRef<HTMLElement>(null);
  const lastScrollYRef = useRef(0);
  const desktopDirectionRef = useRef<1 | -1 | 0>(0);
  const desktopAccumulatedRef = useRef(0);
  const prevPathnameRef = useRef<string | null>(null);
  const openDropdownIdRef = useRef(openDropdownId);
  const isHoverPreviewRef = useRef(isHoverPreview);
  const hoverTimerRef = useRef<number | null>(null);

  const clearHoverTimer = useCallback(() => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearHoverTimer();
  }, [clearHoverTimer]);

  useEffect(() => {
    openDropdownIdRef.current = openDropdownId;
    isHoverPreviewRef.current = isHoverPreview;
  }, [openDropdownId, isHoverPreview]);

  const closeAllMenus = useCallback(() => {
    clearHoverTimer();
    openDropdownIdRef.current = null;
    isHoverPreviewRef.current = false;
    setOpenDropdownId(null);
    setIsHoverPreview(false);
    setIsMobileMenuOpen(false);
  }, [clearHoverTimer]);

  // Notify any active `/about` exit View Transition right as the next route commits
  // so its incoming snapshot captures real content underneath the sliding `/about` sheet.
  useLayoutEffect(() => {
    closeAllMenus();
    setIsScrollHidden(false);
    setIsDesktopScrollHidden(false);
    desktopDirectionRef.current = 0;
    desktopAccumulatedRef.current = 0;
    const syncScrollRaf = window.requestAnimationFrame(() => {
      lastScrollYRef.current = window.scrollY;
    });

    const prev = prevPathnameRef.current;
    prevPathnameRef.current = pathname;

    if (prev === "/about" && pathname !== "/about") {
      notifyAboutExited();
    }

    return () => window.cancelAnimationFrame(syncScrollRaf);
  }, [pathname, closeAllMenus]);

  useEffect(() => {
    const heroNameEl = document.querySelector("h1[data-hero-name]");
    if (!heroNameEl) {
      let initRaf: number | null = null;
      const updateFromScroll = () => {
        setHasScrolledPastHero(window.scrollY > HIDE_SCROLL_THRESHOLD);
      };
      initRaf = window.requestAnimationFrame(updateFromScroll);
      window.addEventListener("scroll", updateFromScroll, { passive: true });
      return () => {
        if (initRaf !== null) window.cancelAnimationFrame(initRaf);
        window.removeEventListener("scroll", updateFromScroll);
      };
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setHasScrolledPastHero(
          window.scrollY > TOP_REVEAL_THRESHOLD && !entry.isIntersecting
        );
      },
      { threshold: 0, rootMargin: "-64px 0px 0px 0px" }
    );

    observer.observe(heroNameEl);
    return () => observer.disconnect();
  }, [pathname]);

  useEffect(() => {
    let rafId: number | null = window.requestAnimationFrame(() => {
      rafId = null;
      lastScrollYRef.current = window.scrollY;
    });

    const updateVisibility = () => {
      rafId = null;
      const currentY = window.scrollY;
      const lastY = lastScrollYRef.current;

      if (currentY <= TOP_REVEAL_THRESHOLD) {
        setIsScrollHidden(false);
        setIsDesktopScrollHidden(false);
        desktopDirectionRef.current = 0;
        desktopAccumulatedRef.current = 0;
        lastScrollYRef.current = currentY;
        return;
      }

      if (document.documentElement.hasAttribute("data-postfooter-autohide")) {
        lastScrollYRef.current = currentY;
        return;
      }

      const delta = currentY - lastY;

      if (currentY > HIDE_SCROLL_THRESHOLD && delta > SCROLL_DELTA_THRESHOLD) {
        setIsScrollHidden(true);
      } else if (-delta > SCROLL_DELTA_THRESHOLD) {
        setIsScrollHidden(false);
      }

      // Accumulate directional distance on desktop so tiny wheel/Lenis bounce
      // cannot ping-pong the header hide/reveal state.
      if (delta !== 0) {
        const direction: 1 | -1 = delta > 0 ? 1 : -1;
        if (direction !== desktopDirectionRef.current) {
          desktopDirectionRef.current = direction;
          desktopAccumulatedRef.current = Math.abs(delta);
        } else {
          desktopAccumulatedRef.current += Math.abs(delta);
        }

        if (
          direction === 1 &&
          currentY > DESKTOP_HIDE_SCROLL_THRESHOLD &&
          desktopAccumulatedRef.current >= DESKTOP_HIDE_DISTANCE
        ) {
          setIsDesktopScrollHidden(true);
        } else if (
          direction === -1 &&
          desktopAccumulatedRef.current >= DESKTOP_REVEAL_DISTANCE
        ) {
          setIsDesktopScrollHidden(false);
        }
      }

      lastScrollYRef.current = currentY;
    };

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateVisibility);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!navbarRef.current?.contains(event.target as Node)) {
        clearHoverTimer();
        openDropdownIdRef.current = null;
        isHoverPreviewRef.current = false;
        setOpenDropdownId(null);
        setIsHoverPreview(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeAllMenus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [clearHoverTimer, closeAllMenus]);

  useEffect(() => {
    // External sections (e.g. SheetStack, CoverSheet) set `data-navbar-suppress`
    // on <html> so Navbar stays hidden even on upward scroll while active.
    // Normal scroll-hide/reveal resumes once the attribute is removed.
    const syncSuppression = () => {
      const suppressed = document.documentElement.hasAttribute(
        "data-navbar-suppress"
      );
      setIsNavbarSuppressed(suppressed);
      if (suppressed) {
        setIsHoverWithin(false);
        setIsFocusWithin(false);
        closeAllMenus();
      }
    };

    syncSuppression();
    const observer = new MutationObserver(syncSuppression);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-navbar-suppress"],
    });
    return () => observer.disconnect();
  }, [closeAllMenus]);

  const isLockedVisible =
    openDropdownId !== null ||
    isMobileMenuOpen ||
    isFocusWithin ||
    isHoverWithin;

  const openDropdownOnHover = useCallback(
    (id: string) => {
      if (document.documentElement.hasAttribute("data-navbar-suppress")) {
        return;
      }
      if (openDropdownIdRef.current === id) {
        clearHoverTimer();
        return;
      }
      if (hoverTimerRef.current !== null) {
        return;
      }
      hoverTimerRef.current = window.setTimeout(() => {
        hoverTimerRef.current = null;
        if (document.documentElement.hasAttribute("data-navbar-suppress")) {
          return;
        }
        openDropdownIdRef.current = id;
        isHoverPreviewRef.current = true;
        setOpenDropdownId(id);
        setIsHoverPreview(true);
      }, HOVER_OPEN_DELAY_MS);
    },
    [clearHoverTimer]
  );

  const closeDropdownOnLeave = useCallback(
    (id: string) => {
      clearHoverTimer();
      if (isHoverPreviewRef.current && openDropdownIdRef.current === id) {
        hoverTimerRef.current = window.setTimeout(() => {
          hoverTimerRef.current = null;
          if (isHoverPreviewRef.current && openDropdownIdRef.current === id) {
            openDropdownIdRef.current = null;
            isHoverPreviewRef.current = false;
            setOpenDropdownId(null);
            setIsHoverPreview(false);
          }
        }, HOVER_CLOSE_DELAY_MS);
      }
    },
    [clearHoverTimer]
  );

  const toggleDesktopDropdown = useCallback(
    (id: string) => {
      clearHoverTimer();
      if (openDropdownIdRef.current === id && isHoverPreviewRef.current) {
        isHoverPreviewRef.current = false;
        setIsHoverPreview(false);
        return;
      }
      isHoverPreviewRef.current = false;
      setIsHoverPreview(false);
      const next = openDropdownIdRef.current === id ? null : id;
      openDropdownIdRef.current = next;
      setOpenDropdownId(next);
    },
    [clearHoverTimer]
  );

  return {
    navbarRef,
    shouldHide: isAboutRoute
      ? false
      : isNavbarSuppressed || (isDesktopScrollHidden && !isLockedVisible),
    mobileShouldHide: isAboutRoute
      ? false
      : isNavbarSuppressed || (isScrollHidden && !isLockedVisible),
    isAboutRoute,
    isComponentRoute,
    hasScrolledPastHero,
    openDropdownId,
    isMobileMenuOpen,
    setIsFocusWithin,
    setIsHoverWithin,
    setIsMobileMenuOpen,
    closeAllMenus,
    openDropdownOnHover,
    closeDropdownOnLeave,
    toggleDesktopDropdown,
  };
}
