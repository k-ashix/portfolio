"use client";

import { useCallback, useId, useState, type MouseEvent } from "react";
import Link from "next/link";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { useLoader } from "@/app/components/PageLoader";
import { CALM_EASE } from "@/app/lib/motion";
import { PaperTexture } from "@/app/components/ui/PaperTexture";
import { useSmoothScroll } from "@/app/components/ui/SmoothScroll";
import { usePixelFill } from "@/app/components/Button";
import {
  BRAND_NAME,
  HERO_STATUS_LABEL,
  MOBILE_NAV_CONTENT,
  NAV_ITEMS,
} from "./navConfig";
import { useNavbarState } from "./useNavbarState";
import { BoxFlipLabel } from "./BoxFlipLabel";
import { CornerIndicator } from "./NavIcons";
import { NavDirectAction, NavSubItemRow } from "./NavItems";
import { MobileNav } from "./MobileNav";
import "./Navbar.css";

function NavDropdownTrigger({
  label,
  isOpen,
  panelId,
  onClick,
}: {
  label: string;
  isOpen: boolean;
  panelId: string;
  onClick: () => void;
}) {
  const { setHostRef, bgRef } = usePixelFill(isOpen);

  return (
    <button
      ref={setHostRef}
      type="button"
      aria-expanded={isOpen}
      aria-controls={panelId}
      onClick={onClick}
      className="pixel-fill-host navbar-cell-btn flex h-full min-h-[3.75rem] w-full cursor-pointer flex-col justify-between px-3.5 py-2.5 text-left text-xs font-medium uppercase tracking-[0.06em]"
    >
      <span ref={bgRef} className="pixel-fill-bg" aria-hidden="true" />
      <BoxFlipLabel label={label} className="relative z-10" />
      <CornerIndicator className="navbar-corner-indicator relative z-10" />
    </button>
  );
}

export function Navbar() {
  const {
    navbarRef,
    shouldHide,
    hasScrolledPastHero,
    openDropdownId,
    setIsFocusWithin,
    setIsHoverWithin,
    setIsMobileMenuOpen,
    closeAllMenus,
    openDropdownOnHover,
    closeDropdownOnLeave,
    toggleDesktopDropdown,
  } = useNavbarState();

  const { isRevealing } = useLoader();
  const { scrollTo } = useSmoothScroll();
  const isLoaderDone = isRevealing;
  const shouldReduceMotion = Boolean(useReducedMotion());
  const baseId = useId();
  // Keep visited WORK item IDs in Navbar state so desktop and MobileNav share
  // the ticked indicator across the session without persisting past refresh.
  const [visitedSubIds, setVisitedSubIds] = useState<Set<string>>(
    () => new Set()
  );

  const handleBrandClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      closeAllMenus();
      if (typeof window !== "undefined" && window.location.pathname === "/") {
        event.preventDefault();
        if (window.location.search || window.location.hash) {
          window.history.replaceState(null, "", "/");
        }
        scrollTo(0);
      }
    },
    [closeAllMenus, scrollTo]
  );

  const markSubVisited = useCallback((id: string) => {
    setVisitedSubIds((current) => {
      if (current.has(id)) return current;
      const next = new Set(current);
      next.add(id);
      return next;
    });
  }, []);

  const panelMotionProps = shouldReduceMotion
    ? {
        initial: { opacity: 0 },
        animate: { opacity: 1, transition: { duration: 0.12 } },
        exit: { opacity: 0, transition: { duration: 0.08 } },
      }
    : {
        initial: {
          opacity: 0,
          clipPath: "inset(0% 0% 100% 0%)",
        },
        animate: {
          opacity: 1,
          clipPath: "inset(0% 0% 0% 0%)",
          transition: {
            clipPath: { duration: 0.24, ease: [0.23, 1, 0.32, 1] as const },
            opacity: { duration: 0.16, ease: "easeOut" as const },
          },
        },
        exit: {
          opacity: 0,
          clipPath: "inset(0% 0% 100% 0%)",
          transition: {
            clipPath: { duration: 0.16, ease: [0.23, 1, 0.32, 1] as const },
            opacity: { duration: 0.12, ease: "easeOut" as const },
          },
        },
      };

  const brandMotionProps = shouldReduceMotion
    ? {
        initial: { opacity: 0, y: 0 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: 0 },
        transition: { duration: 0.15 },
      }
    : {
        initial: { opacity: 0, y: 10 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -10 },
        transition: { duration: 0.28, ease: CALM_EASE },
      };

  return (
    <>
      <header
        ref={navbarRef}
        data-hidden={shouldHide}
        data-entered={isLoaderDone}
        data-scrolled={hasScrolledPastHero}
        onPointerEnter={() => setIsHoverWithin(true)}
        onPointerLeave={() => setIsHoverWithin(false)}
        onFocusCapture={() => setIsFocusWithin(true)}
        onBlurCapture={(event) => {
          if (
            !navbarRef.current?.contains(event.relatedTarget as Node | null)
          ) {
            setIsFocusWithin(false);
            closeAllMenus();
          }
        }}
        className={`navbar-shell fixed inset-x-0 top-0 z-40 hidden px-3 pt-2.5 sm:px-5 sm:pt-3.5 lg:block ${
          isLoaderDone
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      >
        <div className="navbar-frame relative hidden w-full lg:block">
          <PaperTexture />

          <nav
            aria-label="Primary"
            className="relative z-10 grid grid-cols-2 md:grid-cols-[minmax(14rem,2.4fr)_repeat(4,minmax(6.75rem,1fr))]"
          >
            {/* Left cell: status micro-label on Hero, settles into ASHISH KUMAR on scroll */}
            <Link
              href="/"
              onClick={handleBrandClick}
              aria-label={
                hasScrolledPastHero
                  ? undefined
                  : `${HERO_STATUS_LABEL} — ${BRAND_NAME} Home`
              }
              className="navbar-brand-link flex min-h-[3.5rem] items-center overflow-hidden px-3.5 py-2.5 whitespace-nowrap sm:px-5"
            >
              <AnimatePresence mode="wait" initial={false}>
                {hasScrolledPastHero ? (
                  <m.span
                    key="brand"
                    {...brandMotionProps}
                    className="navbar-brand inline-block text-sm font-bold uppercase tracking-[0.06em] sm:text-base"
                  >
                    {BRAND_NAME}
                  </m.span>
                ) : (
                  <m.span
                    key="status"
                    {...brandMotionProps}
                    className="navbar-status inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.08em] sm:text-xs"
                  >
                    <span
                      className="navbar-status-dot inline-block size-1.5 rounded-full"
                      aria-hidden="true"
                    />
                    <span>{HERO_STATUS_LABEL}</span>
                  </m.span>
                )}
              </AnimatePresence>
            </Link>

            {/* Desktop navigation cells */}
            <ul className="contents max-md:hidden">
              {NAV_ITEMS.map((item) => {
                const isOpen = openDropdownId === item.id;
                const panelId = `${baseId}-panel-${item.id}`;

                return (
                  <li
                    key={item.id}
                    className="navbar-cell-divider relative border-l"
                    onPointerEnter={(event) => {
                      if (
                        item.children?.length &&
                        event.pointerType !== "touch" &&
                        window.matchMedia("(hover: hover)").matches
                      ) {
                        openDropdownOnHover(item.id);
                      }
                    }}
                    onPointerMove={(event) => {
                      if (
                        item.children?.length &&
                        !isOpen &&
                        event.pointerType !== "touch" &&
                        window.matchMedia("(hover: hover)").matches
                      ) {
                        openDropdownOnHover(item.id);
                      }
                    }}
                    onPointerLeave={(event) => {
                      if (
                        item.children?.length &&
                        event.pointerType !== "touch"
                      ) {
                        closeDropdownOnLeave(item.id);
                      }
                    }}
                  >
                    {item.children?.length ? (
                      <>
                        <NavDropdownTrigger
                          label={item.label}
                          isOpen={isOpen}
                          panelId={panelId}
                          onClick={() => toggleDesktopDropdown(item.id)}
                        />

                        <AnimatePresence>
                          {isOpen && (
                            <m.div
                              id={panelId}
                              {...panelMotionProps}
                              className="navbar-dropdown-panel absolute top-[calc(100%-1px)] left-[-1px] z-30 w-[calc(100%+2px)]"
                            >
                              <PaperTexture />
                              <ul className="relative z-10 divide-y divide-[var(--navbar-border)]">
                                {item.children.map((sub, subIndex) => (
                                  <m.li
                                    key={sub.id}
                                    initial={
                                      shouldReduceMotion
                                        ? false
                                        : { opacity: 0, y: -4 }
                                    }
                                    animate={
                                      shouldReduceMotion
                                        ? undefined
                                        : {
                                            opacity: 1,
                                            y: 0,
                                            transition: {
                                              duration: 0.18,
                                              delay: 0.03 + subIndex * 0.025,
                                              ease: [0.23, 1, 0.32, 1] as const,
                                            },
                                          }
                                    }
                                  >
                                    <NavSubItemRow
                                      sub={sub}
                                      index={
                                        sub.href ? subIndex + 1 : undefined
                                      }
                                      isVisited={visitedSubIds.has(sub.id)}
                                      onMarkVisited={markSubVisited}
                                      onNavigate={closeAllMenus}
                                    />
                                  </m.li>
                                ))}
                              </ul>
                            </m.div>
                          )}
                        </AnimatePresence>
                      </>
                    ) : (
                      <NavDirectAction
                        item={item}
                        layout="desktop"
                        onNavigate={closeAllMenus}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </header>

      <MobileNav
        content={MOBILE_NAV_CONTENT}
        hidden={!isLoaderDone || shouldHide}
        onOpenChange={setIsMobileMenuOpen}
        visitedIds={visitedSubIds}
        onMarkVisited={markSubVisited}
      />
    </>
  );
}
