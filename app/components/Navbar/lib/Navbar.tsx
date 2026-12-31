"use client";

import { useCallback, useId, useState, type MouseEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { ArrowLeftIcon } from "lucide-react";
import { useLoader } from "@/app/components/PageLoader";
import { CALM_EASE } from "@/app/lib/motion";
import { interceptAboutExitClick } from "@/app/lib/about-route-transition";
import { AshixSignatureMark } from "@/app/components/BrandMark";
import { PaperTexture } from "@/app/components/ui/PaperTexture";
import { useSmoothScroll } from "@/app/components/ui/SmoothScroll";
import { usePixelFill } from "@/app/components/Button";
import {
  ACTIVE_ABOUT_NAV_ITEMS,
  ACTIVE_NAV_ITEMS,
  BRAND_NAME,
  HERO_STATUS_LABEL,
  MOBILE_NAV_CONTENT,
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
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const {
    navbarRef,
    shouldHide,
    mobileShouldHide,
    isAboutRoute,
    isComponentRoute,
    hasScrolledPastHero,
    openDropdownId,
    setIsFocusWithin,
    setIsHoverWithin,
    setIsMobileMenuOpen,
    closeAllMenus,
    openDropdownOnHover,
    closeDropdownOnLeave,
    toggleDesktopDropdown,
  } = useNavbarState(pathname);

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
        return;
      }
      interceptAboutExitClick(event, "/", router);
    },
    [closeAllMenus, router, scrollTo]
  );

  const handleAboutBackClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (interceptAboutExitClick(event, "/", router)) {
        closeAllMenus();
      }
    },
    [closeAllMenus, router]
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

  const visibleNavItems = isAboutRoute
    ? ACTIVE_ABOUT_NAV_ITEMS
    : ACTIVE_NAV_ITEMS;

  if (isComponentRoute) {
    return null;
  }

  return (
    <>
      <header
        ref={navbarRef}
        data-route={isAboutRoute ? "about" : "default"}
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
        {isAboutRoute && <PaperTexture />}
        <div className="navbar-frame relative hidden w-full lg:block">
          <PaperTexture />

          <nav
            aria-label="Primary"
            style={{
              gridTemplateColumns: `minmax(14rem, 2.4fr) repeat(${visibleNavItems.length}, minmax(6.75rem, 1fr))`,
            }}
            className="relative z-10 grid"
          >
            {isAboutRoute && (
              <Link
                href="/"
                aria-label="Back to home"
                onClick={handleAboutBackClick}
                className="navbar-about-back-btn"
              >
                <ArrowLeftIcon
                  className="h-4 w-4 lg:h-5 lg:w-5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </Link>
            )}

            {/* Left cell: status micro-label on Hero, settles into ASHISH KUMAR on scroll */}
            <Link
              href="/"
              onClick={handleBrandClick}
              aria-label={
                isAboutRoute || hasScrolledPastHero
                  ? undefined
                  : `${HERO_STATUS_LABEL} — ${BRAND_NAME} Home`
              }
              className="navbar-brand-link flex min-h-[3.5rem] items-center overflow-hidden px-3.5 py-2.5 whitespace-nowrap sm:px-5"
            >
              {isAboutRoute && (
                <span className="navbar-about-compact-brand">
                  <AshixSignatureMark />
                  <span className="sr-only">ASHIX, home</span>
                </span>
              )}
              <span
                className={
                  isAboutRoute
                    ? "navbar-about-desktop-brand inline-flex items-center"
                    : "contents"
                }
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
              </span>
            </Link>

            {isAboutRoute && (
              <a
                href="https://github.com/k-ashix"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                className="navbar-about-mobile-github"
              >
                <svg
                  viewBox="0 0 24 24"
                  width={16}
                  height={16}
                  fill="currentColor"
                  aria-hidden="true"
                  className="block h-4 w-4"
                >
                  <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                </svg>
              </a>
            )}

            {/* Desktop navigation cells */}
            <ul className="contents max-md:hidden">
              {visibleNavItems.map((item) => {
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
                        window.matchMedia("(hover: hover) and (pointer: fine)")
                          .matches
                      ) {
                        openDropdownOnHover(item.id);
                      }
                    }}
                    onPointerMove={(event) => {
                      if (
                        item.children?.length &&
                        !isOpen &&
                        event.pointerType !== "touch" &&
                        window.matchMedia("(hover: hover) and (pointer: fine)")
                          .matches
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

      {!isAboutRoute && (
        <MobileNav
          content={MOBILE_NAV_CONTENT}
          hidden={!isLoaderDone || mobileShouldHide}
          onOpenChange={setIsMobileMenuOpen}
          visitedIds={visitedSubIds}
          onMarkVisited={markSubVisited}
        />
      )}
    </>
  );
}
