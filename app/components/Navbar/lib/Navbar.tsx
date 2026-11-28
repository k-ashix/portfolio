"use client";

import { useId } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useLoader } from "@/app/components/PageLoader";
import {
  BRAND_NAME,
  HERO_STATUS_LABEL,
  NAV_ITEMS,
  type NavItem,
  type NavSubItem,
} from "./navConfig";
import { useNavbarState } from "./useNavbarState";
import "./Navbar.css";

const CALM_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function PaperTexture() {
  return (
    <div
      className="paper-texture pointer-events-none absolute inset-0 z-0"
      aria-hidden="true"
    />
  );
}

function BoxFlipLabel({ label }: { label: string }) {
  return (
    <span className="navbar-box-flip">
      <span className="navbar-box-track">
        <span className="navbar-box-face">{label}</span>
        <span className="navbar-box-face" aria-hidden="true">
          {label}
        </span>
      </span>
    </span>
  );
}

function MenuToggleIcon({ isOpen }: { isOpen: boolean }) {
  return (
    <svg
      width="16"
      height="12"
      viewBox="0 0 16 12"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      {isOpen ? (
        <line
          x1="1"
          y1="6"
          x2="15"
          y2="6"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="square"
        />
      ) : (
        <>
          <line
            x1="1"
            y1="2"
            x2="15"
            y2="2"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="square"
          />
          <line
            x1="1"
            y1="6"
            x2="15"
            y2="6"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="square"
          />
          <line
            x1="1"
            y1="10"
            x2="15"
            y2="10"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="square"
          />
        </>
      )}
    </svg>
  );
}

function CornerIndicator({ className = "" }: { className?: string }) {
  return (
    <svg
      width="7"
      height="7"
      viewBox="0 0 7 7"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path d="M6.5 0V6.5H0" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

function ArrowIndicator({ className = "" }: { className?: string }) {
  return (
    <svg
      width="13"
      height="10"
      viewBox="0 0 13 10"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M0.5 5H11.5M11.5 5L7.5 1M11.5 5L7.5 9"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="square"
      />
    </svg>
  );
}

function NavDirectAction({
  item,
  layout,
  onNavigate,
}: {
  item: NavItem;
  layout: "desktop" | "mobile";
  onNavigate: () => void;
}) {
  const isAccent = item.variant === "accent";
  const layoutClasses =
    layout === "desktop"
      ? "h-full min-h-[3.75rem] flex-col justify-between"
      : "min-h-[3rem] items-center justify-between";

  const sharedClasses = `navbar-cell-btn flex w-full px-3.5 py-2.5 text-left text-xs font-medium uppercase tracking-[0.06em] ${layoutClasses} ${isAccent ? "navbar-cell-accent" : ""
    }`;

  const arrow = isAccent ? (
    <ArrowIndicator
      className={`navbar-arrow-indicator ${layout === "desktop" ? "self-end" : ""}`}
    />
  ) : null;

  if (item.href) {
    return (
      <Link href={item.href} onClick={onNavigate} className={sharedClasses}>
        <BoxFlipLabel label={item.label} />
        {arrow}
      </Link>
    );
  }

  return (
    <button
      type="button"
      aria-disabled="true"
      className={`${sharedClasses} cursor-pointer`}
    >
      <BoxFlipLabel label={item.label} />
      {arrow}
    </button>
  );
}

function NavSubItemRow({
  sub,
  compact,
  onNavigate,
}: {
  sub: NavSubItem;
  compact?: boolean;
  onNavigate: () => void;
}) {
  if (sub.href) {
    return (
      <Link
        href={sub.href}
        onClick={onNavigate}
        className={`navbar-subitem block font-medium uppercase tracking-[0.05em] ${compact ? "px-4 py-2 text-[0.7rem]" : "px-3.5 py-2.5 text-xs"
          }`}
      >
        {sub.label}
      </Link>
    );
  }

  return (
    <button
      type="button"
      aria-disabled="true"
      className={`navbar-subitem flex w-full cursor-default flex-col gap-0.5 text-left ${compact ? "px-4 py-2" : "px-3.5 py-2.5"
        }`}
    >
      <span
        className={`font-medium uppercase tracking-[0.05em] ${compact ? "text-[0.7rem]" : "text-xs"
          }`}
      >
        {sub.label}
      </span>
      {sub.note && (
        <span
          className={`tracking-[0.03em] opacity-65 ${compact ? "text-[0.6rem]" : "text-[0.65rem]"
            }`}
        >
          {sub.note}
        </span>
      )}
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
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => toggleDesktopDropdown(item.id)}
                        className="navbar-cell-btn flex h-full min-h-[3.75rem] w-full cursor-pointer flex-col justify-between px-3.5 py-2.5 text-left text-xs font-medium uppercase tracking-[0.06em]"
                      >
                        <BoxFlipLabel label={item.label} />
                        <CornerIndicator className="navbar-corner-indicator" />
                      </button>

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
