"use client";

import { useId } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useLoader } from "@/app/components/PageLoader";
import { CALM_EASE } from "@/app/lib/motion";
import { PaperTexture } from "@/app/components/ui/PaperTexture";
import { usePixelFill } from "@/app/components/Button";
import {
  BRAND_NAME,
  HERO_STATUS_LABEL,
  NAV_ITEMS,
} from "./navConfig";
import { useNavbarState } from "./useNavbarState";
import { BoxFlipLabel } from "./BoxFlipLabel";
import { MenuToggleIcon, CornerIndicator } from "./NavIcons";
import { NavDirectAction, NavSubItemRow } from "./NavItems";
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
    isMobileMenuOpen,
    mobileSubmenuId,
    setIsFocusWithin,
    setIsHoverWithin,
    closeAllMenus,
    openDropdownOnHover,
    closeDropdownOnLeave,
    toggleDesktopDropdown,
    toggleMobileMenu,
    toggleMobileSubmenu,
  } = useNavbarState();

  const { phase } = useLoader();
  const isLoaderDone = phase === "done";
  const shouldReduceMotion = Boolean(useReducedMotion());
  const baseId = useId();
  const mobileMenuId = `${baseId}-mobile-menu`;

  const panelMotionProps = shouldReduceMotion
    ? { initial: { opacity: 1 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
      initial: { opacity: 0, y: -4 },
      animate: { opacity: 1, y: 0 },
      exit: { opacity: 0, y: -4 },
      transition: { duration: 0.16, ease: CALM_EASE },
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
    <header
      ref={navbarRef}
      data-hidden={shouldHide}
      data-entered={isLoaderDone}
      data-scrolled={hasScrolledPastHero}
      onPointerEnter={() => setIsHoverWithin(true)}
      onPointerLeave={() => setIsHoverWithin(false)}
      onFocusCapture={() => setIsFocusWithin(true)}
      onBlurCapture={(event) => {
        if (!navbarRef.current?.contains(event.relatedTarget as Node | null)) {
          setIsFocusWithin(false);
          closeAllMenus();
        }
      }}
      className={`navbar-shell fixed inset-x-0 top-0 z-40 px-3 pt-2.5 sm:px-5 sm:pt-3.5 ${isLoaderDone ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
    >
      <div className="navbar-frame relative w-full">
        <PaperTexture />

        <nav
          aria-label="Primary"
          className="relative z-10 grid grid-cols-2 md:grid-cols-[minmax(14rem,2.4fr)_repeat(5,minmax(6.75rem,1fr))]"
        >
          {/* Left cell: status micro-label on Hero, settles into ASHISH KUMAR on scroll */}
          <Link
            href="/"
            aria-label={BRAND_NAME}
            className="navbar-brand-link flex min-h-[3.5rem] items-center overflow-hidden px-3.5 py-2.5 whitespace-nowrap sm:px-5"
          >
            <AnimatePresence mode="wait" initial={false}>
              {hasScrolledPastHero ? (
                <motion.span
                  key="brand"
                  {...brandMotionProps}
                  className="navbar-brand inline-block text-sm font-bold uppercase tracking-[0.06em] sm:text-base"
                >
                  {BRAND_NAME}
                </motion.span>
              ) : (
                <motion.span
                  key="status"
                  {...brandMotionProps}
                  className="navbar-status inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.08em] sm:text-xs"
                >
                  <span
                    className="navbar-status-dot inline-block size-1.5 rounded-full"
                    aria-hidden="true"
                  />
                  <span>{HERO_STATUS_LABEL}</span>
                </motion.span>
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
                  onPointerLeave={(event) => {
                    if (item.children?.length && event.pointerType !== "touch") {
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
                          <motion.div
                            id={panelId}
                            {...panelMotionProps}
                            className="navbar-dropdown-panel absolute top-full left-[-1px] z-30 w-[calc(100%+2px)]"
                          >
                            <PaperTexture />
                            <ul className="relative z-10 divide-y divide-[var(--navbar-border)]">
                              {item.children.map((sub) => (
                                <li key={sub.id}>
                                  <NavSubItemRow
                                    sub={sub}
                                    onNavigate={closeAllMenus}
                                  />
                                </li>
                              ))}
                            </ul>
                          </motion.div>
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

          {/* Mobile MENU toggle cell */}
          <div className="navbar-cell-divider relative border-l md:hidden">
            <button
              type="button"
              aria-expanded={isMobileMenuOpen}
              aria-controls={mobileMenuId}
              onClick={toggleMobileMenu}
              className="navbar-cell-btn flex h-full min-h-[3.5rem] w-full cursor-pointer items-center justify-between px-3.5 py-2.5 text-xs font-medium uppercase tracking-[0.06em]"
            >
              <BoxFlipLabel label="MENU" />
              <MenuToggleIcon isOpen={isMobileMenuOpen} />
            </button>
          </div>
        </nav>

        {/* Mobile stacked right-aligned drawer */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              id={mobileMenuId}
              {...panelMotionProps}
              className="navbar-mobile-drawer absolute top-full right-[-1px] z-30 w-1/2 md:hidden"
            >
              <PaperTexture />
              <ul className="relative z-10 divide-y divide-[var(--navbar-border)]">
                {NAV_ITEMS.map((item) => {
                  const isSubOpen = mobileSubmenuId === item.id;
                  const subId = `${baseId}-mobile-sub-${item.id}`;

                  return (
                    <li key={item.id}>
                      {item.children?.length ? (
                        <>
                          <button
                            type="button"
                            aria-expanded={isSubOpen}
                            aria-controls={subId}
                            onClick={() => toggleMobileSubmenu(item.id)}
                            className="navbar-cell-btn flex min-h-[3rem] w-full cursor-pointer items-center justify-between px-3.5 py-2.5 text-left text-xs font-medium uppercase tracking-[0.06em]"
                          >
                            <BoxFlipLabel label={item.label} />
                            <CornerIndicator
                              className={`self-end transition-transform duration-200 ${isSubOpen ? "-scale-y-100" : ""
                                }`}
                            />
                          </button>
                          {isSubOpen && (
                            <ul
                              id={subId}
                              className="navbar-cell-divider divide-y divide-[var(--navbar-border)] border-t"
                            >
                              {item.children.map((sub) => (
                                <li key={sub.id}>
                                  <NavSubItemRow
                                    sub={sub}
                                    compact
                                    onNavigate={closeAllMenus}
                                  />
                                </li>
                              ))}
                            </ul>
                          )}
                        </>
                      ) : (
                        <NavDirectAction
                          item={item}
                          layout="mobile"
                          onNavigate={closeAllMenus}
                        />
                      )}
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
