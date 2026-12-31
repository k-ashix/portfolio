"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  ArrowUpIcon,
  EqualIcon,
  SearchIcon,
  XIcon,
} from "lucide-react";
import { AshixSignatureMark } from "@/app/components/BrandMark";
import { ShadeToggleButton } from "@/app/components/CoverSheet";
import { PaperTexture } from "@/app/components/ui/PaperTexture";
import { useSmoothScroll } from "@/app/components/ui/SmoothScroll";
import {
  ALL_SEARCH_ENTRIES,
  COMPONENT_NAV_LINKS,
  COMPONENT_SEARCH_ITEMS,
  type ComponentSearchEntry,
} from "./componentData";
import "./ComponentCommandBar.css";

const SCROLL_TOP_THRESHOLD = 240;

/**
 * `/component`-scoped navigation chrome, centered mobile dock, scrolled-only
 * scroll-to-top control, and `Ctrl+K` / `⌘+K` command palette.
 */
export function ComponentCommandBar() {
  const router = useRouter();
  const { scrollTo } = useSmoothScroll();
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isMac, setIsMac] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const dockRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setIsMac(
      typeof navigator !== "undefined" &&
        /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent)
    );
  }, []);

  // Show scroll-to-top button only after actual scrolling.
  useEffect(() => {
    const updateScroll = () => {
      setIsScrolled(window.scrollY > SCROLL_TOP_THRESHOLD);
    };
    const rafId = window.requestAnimationFrame(updateScroll);
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", updateScroll);
    };
  }, []);

  const openPalette = useCallback((trigger?: HTMLElement | null) => {
    lastTriggerRef.current =
      trigger ?? (document.activeElement as HTMLElement | null);
    setIsMenuOpen(false);
    setQuery("");
    setSelectedIndex(0);
    setIsPaletteOpen(true);
  }, []);

  const closePalette = useCallback((restoreFocus = false) => {
    setIsPaletteOpen(false);
    const trigger = lastTriggerRef.current;
    lastTriggerRef.current = null;
    if (restoreFocus && trigger && typeof trigger.focus === "function") {
      window.requestAnimationFrame(() => trigger.focus());
    }
  }, []);

  const filteredEntries = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return ALL_SEARCH_ENTRIES;
    return ALL_SEARCH_ENTRIES.filter(
      (entry) =>
        entry.label.toLowerCase().includes(normalized) ||
        entry.group.toLowerCase().includes(normalized)
    );
  }, [query]);

  const navigateToEntry = useCallback(
    (entry: ComponentSearchEntry) => {
      setIsPaletteOpen(false);
      setIsMenuOpen(false);
      router.push(entry.href);
    },
    [router]
  );

  // Global Ctrl+K / Cmd+K shortcut scoped to /component while mounted.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (isPaletteOpen) {
          closePalette(true);
        } else {
          openPalette();
        }
        return;
      }

      if (event.key === "Escape") {
        if (isPaletteOpen) {
          event.preventDefault();
          closePalette(true);
        } else if (isMenuOpen) {
          event.preventDefault();
          setIsMenuOpen(false);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [closePalette, isMenuOpen, isPaletteOpen, openPalette]);

  useEffect(() => {
    if (!isPaletteOpen) return;
    const id = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(id);
  }, [isPaletteOpen]);

  useEffect(() => {
    if (!isMenuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!dockRef.current?.contains(event.target as Node | null)) {
        setIsMenuOpen(false);
      }
    };
    window.addEventListener("pointerdown", handlePointerDown);
    return () => window.removeEventListener("pointerdown", handlePointerDown);
  }, [isMenuOpen]);

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSelectedIndex((prev) =>
        filteredEntries.length ? (prev + 1) % filteredEntries.length : 0
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setSelectedIndex((prev) =>
        filteredEntries.length
          ? (prev - 1 + filteredEntries.length) % filteredEntries.length
          : 0
      );
    } else if (event.key === "Enter" && filteredEntries[selectedIndex]) {
      event.preventDefault();
      navigateToEntry(filteredEntries[selectedIndex]);
    }
  };

  return (
    <>
      {/* Dedicated /component top bar aligned to the centered drafting rail */}
      <header className="component-header">
        <PaperTexture />
        <div className="component-header-inner relative z-10">
          <div className="component-header-left">
            <Link
              href="/"
              aria-label="Back to home"
              className="component-back-btn"
            >
              <ArrowLeftIcon
                className="h-4 w-4 lg:h-5 lg:w-5"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </Link>

            <Link
              href="/"
              aria-label="OPEN TO NEW WORK — ASHISH Home"
              className="component-header-brand"
            >
              <span className="component-brand-mobile">
                <AshixSignatureMark />
              </span>
              <span className="component-brand-status">
                <span className="component-status-dot" aria-hidden="true" />
                <span>OPEN TO NEW WORK</span>
              </span>
            </Link>
          </div>

          <div className="component-header-right">
            <nav
              aria-label="Component navigation"
              className="component-header-nav"
            >
              {COMPONENT_NAV_LINKS.map((item) =>
                item.href ? (
                  <Link
                    key={item.id}
                    href={item.href}
                    data-active={item.active ? "true" : undefined}
                    className="component-nav-link"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span
                    key={item.id}
                    aria-disabled="true"
                    className="component-nav-link"
                  >
                    {item.label}
                  </span>
                )
              )}
            </nav>

            <span className="component-header-sep" aria-hidden="true" />

            <button
              type="button"
              onClick={(event) => openPalette(event.currentTarget)}
              aria-label="Search components and pages"
              aria-keyshortcuts="Control+K Meta+K"
              className="component-search-trigger"
            >
              <SearchIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="inline-flex items-center gap-1">
                <kbd className="component-kbd">{isMac ? "⌘" : "Ctrl"}</kbd>
                <kbd className="component-kbd">K</kbd>
              </span>
            </button>

            <div className="component-header-utilities">
              <a
                href="https://github.com/k-ashix"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                className="component-icon-btn"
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

              <ShadeToggleButton className="component-icon-btn" />
            </div>
          </div>
        </div>
      </header>

      {/* Mobile center-aligned floating search + menu dock */}
      <div ref={dockRef} className="component-mobile-dock">
        {isMenuOpen && (
          <nav
            aria-label="Component mobile navigation"
            className="component-mobile-menu"
          >
            <PaperTexture />
            <ul className="relative z-10 m-0 list-none p-0">
              {COMPONENT_NAV_LINKS.map((item) => (
                <li key={item.id}>
                  {item.href ? (
                    <Link
                      href={item.href}
                      data-active={item.active ? "true" : undefined}
                      onClick={() => setIsMenuOpen(false)}
                      className="component-mobile-menu-link"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <span
                      aria-disabled="true"
                      className="component-mobile-menu-link"
                    >
                      {item.label}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        )}

        <div className="component-mobile-bar">
          <PaperTexture />
          <button
            type="button"
            onClick={(event) => openPalette(event.currentTarget)}
            aria-label="Search components and pages"
            className="component-mobile-search-btn relative z-10"
          >
            <SearchIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Search...</span>
          </button>

          <span
            className="component-mobile-divider relative z-10"
            aria-hidden="true"
          />

          <button
            type="button"
            aria-expanded={isMenuOpen}
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            onClick={() => setIsMenuOpen((open) => !open)}
            className="component-mobile-menu-btn relative z-10"
          >
            {isMenuOpen ? (
              <XIcon
                className="h-4 w-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            ) : (
              <EqualIcon
                className="h-4 w-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            )}
          </button>
        </div>
      </div>

      {/* Scroll-to-top button: visible only after scrolling, dimmed at rest, 100% on hover/focus/active */}
      {isScrolled && (
        <button
          type="button"
          onClick={() => scrollTo(0)}
          aria-label="Scroll to top"
          className="component-scroll-top"
        >
          <PaperTexture />
          <ArrowUpIcon
            className="relative z-10 h-4 w-4"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </button>
      )}

      {/* Search command palette */}
      {isPaletteOpen && (
        <div
          className="component-palette-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closePalette(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Search components and pages"
            className="component-palette"
          >
            <PaperTexture />
            <div className="component-palette-input-row relative z-10">
              <SearchIcon
                className="h-4 w-4 shrink-0 text-[var(--theme-muted)]"
                aria-hidden="true"
              />
              <input
                ref={inputRef}
                type="text"
                inputMode="search"
                enterKeyHint="search"
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSelectedIndex(0);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder="Search components or pages..."
                aria-label="Search components or pages"
                className="component-palette-input"
              />
              {query.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setSelectedIndex(0);
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="component-palette-clear"
                >
                  <XIcon
                    className="h-3.5 w-3.5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </button>
              )}
            </div>

            <div className="relative z-10">
              {filteredEntries.length === 0 ? (
                <p className="component-palette-empty m-0">
                  No matching pages or components.
                </p>
              ) : (
                <ul className="component-palette-list" role="listbox">
                  <li className="component-palette-group" aria-hidden="true">
                    {COMPONENT_SEARCH_ITEMS.length > 0 && !query.trim()
                      ? "Components & Pages"
                      : "Pages"}
                  </li>
                  {filteredEntries.map((entry, index) => (
                    <li
                      key={entry.id}
                      role="option"
                      aria-selected={index === selectedIndex}
                    >
                      <button
                        type="button"
                        data-selected={
                          index === selectedIndex ? "true" : undefined
                        }
                        onMouseEnter={() => setSelectedIndex(index)}
                        onClick={() => navigateToEntry(entry)}
                        className="component-palette-item"
                      >
                        <span>{entry.label}</span>
                        <span className="font-mono text-[0.65rem] uppercase tracking-[0.06em] opacity-60">
                          {entry.group}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
