"use client";

import Link from "next/link";
import { Fragment, useEffect, useId, useRef, useState } from "react";
import type { CSSProperties, MouseEvent, ReactNode } from "react";
import {
  WORK_QUERY_PARAM,
  dispatchOpenWorkSheet,
} from "@/app/components/Engineering";
import { useSmoothScroll } from "@/app/components/ui/SmoothScroll";
import type { MobileNavGroup, MobileNavItem, MobileNavProps } from "./types";
import "./mobile-nav.css";

// Phones and tablets use the menu. At 1024px (lg+) and wider it is hidden.
const DESKTOP_QUERY = "(min-width: 1024px)";
const SUBMENU_RESET_DELAY = 720;

function isGroup(item: MobileNavItem): item is MobileNavGroup {
  return item.kind === "group";
}

function ArrowIcon() {
  return (
    <svg
      className="mn-ar-arrow"
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M1 6h9M6.5 2.5 10 6l-3.5 3.5" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      className="mn-ar-check"
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M2.25 6.25 4.9 8.9 9.75 3.25" />
    </svg>
  );
}

function Lines({ value }: { value: string }) {
  return (
    <>
      {value.split("\n").map((line, index) => (
        <Fragment key={`${index}-${line}`}>
          {index > 0 ? <br /> : null}
          {line}
        </Fragment>
      ))}
    </>
  );
}

type NavLinkProps = {
  href?: string;
  className?: string;
  style?: CSSProperties;
  ariaLabel?: string;
  onNavigate: (href: string) => void;
  children: ReactNode;
};

// Renders a real link only when an href is set. Without one, it stays static
// and does not redirect anywhere.
function NavLink({
  href,
  className,
  style,
  ariaLabel,
  onNavigate,
  children,
}: NavLinkProps) {
  const { scrollTo } = useSmoothScroll();

  if (!href) {
    return (
      <span className={className} style={style}>
        {children}
      </span>
    );
  }

  if (href.startsWith("mailto:") || href.startsWith("tel:")) {
    return (
      <a
        href={href}
        className={className}
        style={style}
        aria-label={ariaLabel}
        onClick={() => onNavigate(href)}
      >
        {children}
      </a>
    );
  }

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (typeof window !== "undefined" && window.location.pathname === "/") {
      if (href.startsWith("/?")) {
        const workId = new URLSearchParams(href.slice(2)).get(WORK_QUERY_PARAM);
        if (workId) {
          event.preventDefault();
          onNavigate(href);
          dispatchOpenWorkSheet(workId);
          return;
        }
      }

      if (href.startsWith("/#")) {
        const hash = href.slice(1);
        event.preventDefault();
        onNavigate(href);
        // Wait one frame so scroll-lock cleanup on <html>/<body> completes first.
        window.requestAnimationFrame(() => scrollTo(hash));
        return;
      }
    }

    onNavigate(href);
  };

  return (
    <Link
      href={href}
      className={className}
      style={style}
      aria-label={ariaLabel}
      onClick={handleClick}
    >
      {children}
    </Link>
  );
}

export function MobileNav({
  content,
  className,
  hidden = false,
  closeOnNavigate = true,
  onNavigate,
  onOpenChange,
  visitedIds,
  onMarkVisited,
}: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const [prevHidden, setPrevHidden] = useState(hidden);
  const [openGroups, setOpenGroups] = useState<Set<string>>(() => new Set());
  const [imagesReady, setImagesReady] = useState(false);
  const reactId = useId();
  const panelId = `mobile-nav-${reactId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  if (hidden !== prevHidden) {
    setPrevHidden(hidden);
    if (hidden && open) {
      setOpen(false);
    }
  }

  const prevReportedOpenRef = useRef(open);
  useEffect(() => {
    if (prevReportedOpenRef.current === open) return;
    prevReportedOpenRef.current = open;
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  const labels = {
    open: content.labels?.open ?? "Menu",
    close: content.labels?.close ?? "Close",
    menu: content.labels?.menu ?? "Menu",
  };

  // Escape closes the panel. This matches the reference interaction.
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // Lock the page behind the overlay while the menu is open, but only when
  // the host page can actually scroll.
  useEffect(() => {
    if (!open) return;

    const html = document.documentElement;
    const body = document.body;
    const pageScrolls =
      html.scrollHeight > html.clientHeight ||
      body.scrollHeight > body.clientHeight;

    if (!pageScrolls) return;

    const previousHtmlOverflow = html.style.overflow;
    const previousBodyOverflow = body.style.overflow;

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";

    return () => {
      html.style.overflow = previousHtmlOverflow;
      body.style.overflow = previousBodyOverflow;
    };
  }, [open]);

  // The reference resets the accordion 720ms after closing, unless the menu
  // is opened again before that delay ends.
  useEffect(() => {
    if (open) return;

    const timer = window.setTimeout(() => {
      // Keep the same Set when nothing is open, so the closed page does not
      // schedule an unnecessary re-render after load.
      setOpenGroups((current) => (current.size === 0 ? current : new Set()));
    }, SUBMENU_RESET_DELAY);

    return () => window.clearTimeout(timer);
  }, [open]);

  // Close the menu when the viewport reaches desktop width, so the page cannot
  // stay scroll-locked with a hidden panel.
  useEffect(() => {
    const media = window.matchMedia(DESKTOP_QUERY);
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false);
    };

    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  // Start loading submenu images on the first trigger interaction. This
  // mirrors the reference's data-src swap and keeps the closed page light.
  const primeMenu = () => {
    if (!imagesReady) setImagesReady(true);
    window.dispatchEvent(new Event("fonts:activate-mobilenav"));
  };

  const handleNavigate = (href: string) => {
    onNavigate?.(href);
    if (closeOnNavigate) setOpen(false);
  };

  const toggleGroup = (id: string) => {
    setOpenGroups((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const showFooter =
    Boolean(content.primaryAction) || Boolean(content.meta?.length);

  return (
    <div
      className={`mobile-nav${className ? ` ${className}` : ""}`}
      data-open={open ? "true" : "false"}
      data-hidden={hidden ? "true" : "false"}
    >
      <header className="hd" aria-hidden={hidden} inert={hidden}>
        <div className="wrap hd-in">
          <button
            className="burger"
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onPointerEnter={primeMenu}
            onPointerDown={primeMenu}
            onTouchStart={primeMenu}
            onFocus={primeMenu}
            onClick={() => {
              primeMenu();
              setOpen((value) => !value);
            }}
          >
            <span className="burger-labels">
              <span className="burger-label-open" aria-hidden={open}>
                {labels.open}
              </span>
              <span className="burger-label-close" aria-hidden={!open}>
                {labels.close}
              </span>
            </span>
            <i aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="logo-bar">
        <div className="wrap">
          <NavLink
            className="logo"
            href={content.brand.href}
            ariaLabel={content.brand.ariaLabel ?? `${content.brand.name}, home`}
            onNavigate={handleNavigate}
          >
            {content.brand.name}
          </NavLink>
        </div>
      </div>

      <div
        className={`mnav${open ? " open" : ""}`}
        id={panelId}
        aria-hidden={!open}
        inert={!open}
      >
        <nav className="mn-list" aria-label={labels.menu}>
          {content.items.map((item, index) => {
            const style = { "--i": index } as CSSProperties;

            if (isGroup(item)) {
              const expanded = openGroups.has(item.id);
              const submenuId = `${panelId}-${item.id}`;

              return (
                <div
                  key={item.id}
                  className={`mn-g${expanded ? " on" : ""}`}
                  style={style}
                >
                  <button
                    type="button"
                    className="mn-l"
                    aria-expanded={expanded}
                    aria-controls={submenuId}
                    onClick={() => toggleGroup(item.id)}
                  >
                    <span className="mn-t">
                      <span>{item.label}</span>
                    </span>
                    {item.count ? <sup>{item.count}</sup> : null}
                    <i className="mn-pl" aria-hidden="true" />
                  </button>

                  <div className="mn-sub" id={submenuId} inert={!expanded}>
                    <div>
                      {item.children.map((child, childIndex) => {
                        const isVisited = Boolean(
                          child.id && visitedIds?.has(child.id)
                        );

                        return (
                          <NavLink
                            key={`${child.label}-${childIndex}`}
                            className="mn-sub-item"
                            href={child.href}
                            onNavigate={(href) => {
                              if (child.id) onMarkVisited?.(child.id);
                              handleNavigate(href);
                            }}
                          >
                            {child.image && imagesReady ? (
                              // Plain img keeps the exact 44px layout used by the reference.
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={child.image}
                                alt={child.imageAlt ?? ""}
                                width={44}
                                height={44}
                                loading="lazy"
                                decoding="async"
                                draggable={false}
                              />
                            ) : (
                              <span
                                className="mn-sub-fallback"
                                aria-hidden="true"
                              />
                            )}
                            <span>{child.label}</span>
                            <span
                              className="mn-ar"
                              data-visited={isVisited ? "true" : "false"}
                              aria-hidden="true"
                            >
                              <ArrowIcon />
                              <CheckIcon />
                            </span>
                          </NavLink>
                        );
                      })}

                      {item.footerLink ? (
                        <NavLink
                          className="mn-sub-item mn-all"
                          href={item.footerLink.href}
                          onNavigate={handleNavigate}
                        >
                          {item.footerLink.label}
                        </NavLink>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <NavLink
                key={item.id}
                className="mn-l"
                style={style}
                href={item.href}
                onNavigate={handleNavigate}
              >
                <span className="mn-t">
                  <span>{item.label}</span>
                </span>
                {item.count ? <sup>{item.count}</sup> : null}
              </NavLink>
            );
          })}
        </nav>

        {showFooter ? (
          <div className="mn-foot">
            {content.primaryAction ? (
              <NavLink
                className="btn acc"
                href={content.primaryAction.href}
                onNavigate={handleNavigate}
              >
                <span>{content.primaryAction.label}</span>
                <span className="ic" aria-hidden="true">
                  <ArrowIcon />
                  <ArrowIcon />
                </span>
              </NavLink>
            ) : null}

            {content.meta?.length ? (
              <div className="mn-meta">
                {content.meta.map((meta, index) => (
                  <div key={meta.label ?? `${index}-${meta.value}`}>
                    {meta.label ? (
                      <span className="mono">{meta.label}</span>
                    ) : null}
                    <p>
                      <NavLink href={meta.href} onNavigate={handleNavigate}>
                        <Lines value={meta.value} />
                      </NavLink>
                    </p>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
