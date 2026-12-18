"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const TOP_REVEAL_THRESHOLD = 24;
const HIDE_SCROLL_THRESHOLD = 64;
const SCROLL_DELTA_THRESHOLD = 4;

export function useNavbarState() {
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [isHoverPreview, setIsHoverPreview] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrollHidden, setIsScrollHidden] = useState(false);
  const [isFocusWithin, setIsFocusWithin] = useState(false);
  const [isHoverWithin, setIsHoverWithin] = useState(false);
  const [hasScrolledPastHero, setHasScrolledPastHero] = useState(false);
  const [isNavbarSuppressed, setIsNavbarSuppressed] = useState(false);

  const navbarRef = useRef<HTMLElement>(null);
  const lastScrollYRef = useRef(0);
  const openDropdownIdRef = useRef(openDropdownId);
  const isHoverPreviewRef = useRef(isHoverPreview);

  useEffect(() => {
    openDropdownIdRef.current = openDropdownId;
    isHoverPreviewRef.current = isHoverPreview;
  }, [openDropdownId, isHoverPreview]);

  const closeAllMenus = useCallback(() => {
    setOpenDropdownId(null);
    setIsHoverPreview(false);
    setIsMobileMenuOpen(false);
  }, []);

  useEffect(() => {
    const heroNameEl = document.querySelector("h1[data-hero-name]");
    if (!heroNameEl) {
      const updateFromScroll = () => {
        setHasScrolledPastHero(window.scrollY > HIDE_SCROLL_THRESHOLD);
      };
      updateFromScroll();
      window.addEventListener("scroll", updateFromScroll, { passive: true });
      return () => window.removeEventListener("scroll", updateFromScroll);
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
  }, []);

  useEffect(() => {
    lastScrollYRef.current = window.scrollY;
    let rafId: number | null = null;

    const updateVisibility = () => {
      rafId = null;
      const currentY = window.scrollY;
      const lastY = lastScrollYRef.current;

      if (currentY <= TOP_REVEAL_THRESHOLD) {
        setIsScrollHidden(false);
        lastScrollYRef.current = currentY;
        return;
      }

      if (document.documentElement.hasAttribute("data-postfooter-autohide")) {
        lastScrollYRef.current = currentY;
        return;
      }

      if (
        currentY > HIDE_SCROLL_THRESHOLD &&
        currentY - lastY > SCROLL_DELTA_THRESHOLD
      ) {
        setIsScrollHidden(true);
      } else if (lastY - currentY > SCROLL_DELTA_THRESHOLD) {
        setIsScrollHidden(false);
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
  }, [closeAllMenus]);

  useEffect(() => {
    // External sections (e.g. SheetStack) set `data-navbar-suppress` on <html>
    // so Navbar stays hidden even on upward scroll while inside that section.
    // Normal scroll-hide/reveal resumes automatically once the attribute is removed
    // upon exiting into adjacent sections (About, Footer, or future sections).
    const syncSuppression = () => {
      const suppressed = document.documentElement.hasAttribute(
        "data-navbar-suppress"
      );
      setIsNavbarSuppressed(suppressed);
      if (suppressed) closeAllMenus();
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

  const openDropdownOnHover = useCallback((id: string) => {
    setOpenDropdownId(id);
    setIsHoverPreview(true);
  }, []);

  const closeDropdownOnLeave = useCallback((id: string) => {
    if (isHoverPreviewRef.current && openDropdownIdRef.current === id) {
      setOpenDropdownId(null);
      setIsHoverPreview(false);
    }
  }, []);

  const toggleDesktopDropdown = useCallback((id: string) => {
    if (openDropdownIdRef.current === id && isHoverPreviewRef.current) {
      setIsHoverPreview(false);
      return;
    }
    setIsHoverPreview(false);
    setOpenDropdownId((prev) => (prev === id ? null : id));
  }, []);

  return {
    navbarRef,
    shouldHide: isNavbarSuppressed || (isScrollHidden && !isLockedVisible),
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
