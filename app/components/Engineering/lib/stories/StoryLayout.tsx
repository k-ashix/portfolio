import { Fragment } from "react";
import type { CSSProperties, ReactNode } from "react";
import { PixelButton } from "@/app/components/Button";
import { LiquidText } from "@/app/components/LiquidText";
import { MediaFrame } from "@/app/components/MediaFrame";
import { DEFAULT_WORK_CONTACT_LINKS } from "../workLinks";
import { WorkLinkIconRow } from "../WorkLinkIcons";
import { StoryClickReveal } from "./StoryClickReveal";
import "./StoryLayout.css";

/**
 * Shared container matching `EngineeringSheetFrame` and `About` breakpoints
 * (`px-5 sm:px-8 md:px-10`, `max-w-[1320px]` -> `xl:max-w-[1400px]`).
 */
export const STORY_CONTAINER_CLASS =
  "mx-auto w-full max-w-[1360px] px-5 sm:px-8 md:px-10 xl:max-w-[1480px] 2xl:max-w-[1660px] min-[2200px]:max-w-[1920px]";

/**
 * Uniform block reveal window inside `CoverSheet`: every heading, paragraph,
 * and bullet item sharpens as one cohesive unit (`reveal="line"`) and settles
 * by 72% down the viewport so no sentence is ever half-blurred mid-read.
 */
const STORY_LIQUID_RANGE = { start: 0.92, end: 0.52 } as const;

export interface StoryHeaderProps {
  title: string;
  subtitle: string;
  stats: string;
  links?: readonly StoryActionLink[];
}

export function StoryHeader({
  title,
  subtitle,
  stats,
  links,
}: StoryHeaderProps) {
  return (
    <header
      className={`${STORY_CONTAINER_CLASS} pt-16 pb-4 sm:pt-20 sm:pb-6 lg:pt-28 lg:pb-8`}
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:gap-8">
        <div className="pointer-events-none flex max-w-[52rem] flex-col gap-4 sm:gap-5">
          <LiquidText
            as="h1"
            variant="display"
            reveal="line"
            once
            tone="neutral"
            engine="auto"
            scrollRange={STORY_LIQUID_RANGE}
            text={title}
            className="story-fg m-0 font-bold tracking-[-0.03em] leading-[0.95]"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(2.55rem, 1.65rem + 2.6vw, 5.4rem)",
            }}
          />

          <div className="flex flex-col gap-1.5 sm:gap-2">
            <LiquidText
              as="p"
              variant="lead"
              reveal="line"
              once
              tone="neutral"
              engine="css"
              scrollRange={STORY_LIQUID_RANGE}
              text={subtitle}
              className="story-muted m-0 italic"
              style={{
                fontFamily: "var(--font-editorial)",
                fontSize: "clamp(1.25rem, 1.02rem + 0.75vw, 2.05rem)",
                lineHeight: 1.2,
              }}
            />

            <LiquidText
              as="p"
              variant="caption"
              reveal="line"
              once
              tone="neutral"
              engine="css"
              scrollRange={STORY_LIQUID_RANGE}
              text={stats}
              className="story-muted m-0 whitespace-normal leading-[1.45] uppercase lg:whitespace-nowrap"
              style={{
                fontFamily: "var(--font-tech)",
                fontSize: "clamp(0.56rem, 0.52rem + 0.3vw, 0.96rem)",
                letterSpacing: "clamp(0.04em, 0.2vw, 0.14em)",
              }}
            />
          </div>
        </div>

        <div className="lg:pb-1">
          <WorkLinkIconRow
            links={links}
            workTitle={title}
            dividerHeightClass="hidden h-12 lg:block"
          />
        </div>
      </div>
    </header>
  );
}

export function StoryDivider() {
  return <div aria-hidden="true" className="story-divider" />;
}

export interface StoryChapterProps {
  heading: string;
  children: ReactNode;
}

/**
 * Responsive 2-column editorial chapter (`lg:` split with sticky left heading
 * and `68ch` prose/list column on the right; single column below `lg`).
 */
export function StoryChapter({ heading, children }: StoryChapterProps) {
  return (
    <div className={`${STORY_CONTAINER_CLASS} py-10 sm:py-12 md:py-16`}>
      <StoryDivider />
      <div className="grid grid-cols-1 gap-6 pt-8 sm:gap-8 sm:pt-10 lg:grid-cols-[minmax(0,0.38fr)_minmax(0,0.62fr)] lg:gap-12 lg:pt-12">
        <div className="lg:sticky lg:top-12 lg:self-start">
          <LiquidText
            as="h2"
            variant="headline"
            reveal="line"
            once
            tone="neutral"
            engine="auto"
            scrollRange={STORY_LIQUID_RANGE}
            text={heading}
            className="story-accent m-0 font-bold tracking-[-0.02em] leading-[1.08]"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(1.35rem, 1.05rem + 1.05vw, 2.35rem)",
            }}
          />
        </div>

        <div className="flex max-w-[74ch] flex-col gap-5 sm:gap-6">
          {children}
        </div>
      </div>
    </div>
  );
}

export interface StoryTwoColumnChapterProps {
  heading: string;
  left: ReactNode;
  right: ReactNode;
}

/**
 * Full-width editorial chapter with a top heading and two equal side-by-side
 * columns on `lg:` viewports (single column below `lg`).
 */
export function StoryTwoColumnChapter({
  heading,
  left,
  right,
}: StoryTwoColumnChapterProps) {
  return (
    <div className={`${STORY_CONTAINER_CLASS} py-10 sm:py-12 md:py-16`}>
      <StoryDivider />
      <div className="flex flex-col gap-6 pt-8 sm:gap-8 sm:pt-10 lg:pt-12">
        <LiquidText
          as="h2"
          variant="headline"
          reveal="line"
          once
          tone="neutral"
          engine="auto"
          scrollRange={STORY_LIQUID_RANGE}
          text={heading}
          className="story-accent m-0 font-bold tracking-[-0.02em] leading-[1.08]"
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "clamp(1.35rem, 1.05rem + 1.05vw, 2.35rem)",
          }}
        />

        <div className="grid grid-cols-1 gap-8 sm:gap-10 lg:grid-cols-2 lg:gap-12 xl:gap-16">
          <div className="flex max-w-[68ch] flex-col gap-4 sm:gap-5">
            {left}
          </div>
          <div className="flex max-w-[68ch] flex-col gap-4 sm:gap-5">
            {right}
          </div>
        </div>
      </div>
    </div>
  );
}

export function StoryParagraph({
  children,
  singleLine = false,
}: {
  children: string;
  singleLine?: boolean;
}) {
  if (singleLine) {
    return (
      <div className="w-full" style={{ containerType: "inline-size" }}>
        <LiquidText
          as="p"
          variant="body"
          reveal="line"
          tone="neutral"
          engine="css"
          scrollRange={STORY_LIQUID_RANGE}
          text={children}
          className="story-fg m-0 whitespace-nowrap font-normal leading-[1.7]"
          style={{
            fontFamily: "var(--font-body)",
            fontSize: "clamp(0.52rem, 2.35cqi, 1.02rem)",
          }}
        />
      </div>
    );
  }

  return (
    <LiquidText
      as="p"
      variant="body"
      reveal="line"
      tone="neutral"
      engine="css"
      scrollRange={STORY_LIQUID_RANGE}
      text={children}
      className="story-fg m-0 font-normal leading-[1.7]"
      style={{
        fontFamily: "var(--font-body)",
        fontSize: "clamp(0.95rem, 0.88rem + 0.25vw, 1.22rem)",
      }}
    />
  );
}

export function StoryMutedLead({ children }: { children: string }) {
  return (
    <p
      className="story-muted m-0 font-normal italic leading-[1.6] opacity-85"
      style={{
        fontFamily: "var(--font-editorial)",
        fontSize: "clamp(0.98rem, 0.9rem + 0.25vw, 1.25rem)",
      }}
    >
      {children}
    </p>
  );
}

export interface StoryMediaSplitChapterProps {
  heading: string;
  status: string;
  imageSrc?: string;
  imageAlt: string;
  links: readonly StoryActionLink[];
  contextLabel: string;
  align?: "left" | "right";
  mediaStyle?: CSSProperties;
  children: ReactNode;
}

/**
 * Full-width alternating 2-column chapter (`text` + `image & action links`)
 * with the section headline spanning above both columns. Omits `MediaFrame`
 * cleanly when `imageSrc` is not set (dev-only console.warn, zero dead space).
 */
export function StoryMediaSplitChapter({
  heading,
  status,
  imageSrc,
  imageAlt,
  links,
  contextLabel,
  align = "left",
  mediaStyle,
  children,
}: StoryMediaSplitChapterProps) {
  const isMediaFirst = align === "right";
  const hasImage = Boolean(imageSrc?.trim());
  if (!hasImage && process.env.NODE_ENV === "development") {
    console.warn(
      `[CoverSheet:${contextLabel}] Image src is not set for "${heading}"; omitting MediaFrame.`
    );
  }

  return (
    <div className={`${STORY_CONTAINER_CLASS} py-10 sm:py-12 md:py-16`}>
      <StoryDivider />
      <div className="flex flex-col gap-6 pt-8 sm:gap-8 sm:pt-10 lg:pt-12">
        <LiquidText
          as="h2"
          variant="headline"
          reveal="line"
          once
          tone="neutral"
          engine="auto"
          scrollRange={{ start: 0.88, end: 0.45 }}
          text={heading}
          className="story-accent m-0 font-bold tracking-[-0.02em] leading-[1.08]"
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "clamp(1.35rem, 1.05rem + 1.05vw, 2.35rem)",
          }}
        />

        <div className="grid grid-cols-1 items-start gap-8 sm:gap-10 md:gap-12 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-12 xl:gap-16">
          <div
            className={`flex max-w-[68ch] flex-col gap-4 sm:gap-5 ${isMediaFirst ? "lg:order-2" : "lg:order-1"}`}
          >
            <div className="-mt-2">
              <StorySubheading>{status}</StorySubheading>
            </div>
            {children}
          </div>

          <div
            className={`flex flex-col gap-5 ${isMediaFirst ? "lg:order-1" : "lg:order-2"}`}
          >
            {hasImage && (
              /* Story screenshots use fit="natural" + borderless surface so baked-in PNG rounded corners and full UI stay uncropped. */
              <MediaFrame
                src={imageSrc}
                alt={imageAlt}
                fit="natural"
                sizes="(min-width: 1024px) 44vw, 90vw"
                seam
                style={mediaStyle}
                className="story-media-frameless"
              />
            )}
            <StoryActionRow links={links} contextLabel={contextLabel} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function StorySubheading({ children }: { children: string }) {
  return (
    <LiquidText
      as="h3"
      variant="caption"
      reveal="line"
      tone="neutral"
      engine="css"
      scrollRange={STORY_LIQUID_RANGE}
      text={children}
      className="story-accent m-0 pt-2 uppercase tracking-[0.12em]"
      style={{
        fontFamily: "var(--font-tech)",
        fontSize: "clamp(0.75rem, 0.7rem + 0.2vw, 0.94rem)",
      }}
    />
  );
}

export function StoryBulletList({ items }: { items: readonly string[] }) {
  if (items.length === 0) return null;

  return (
    <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
      {items.map((item) => (
        <li
          key={item}
          className="flex gap-3 leading-[1.6]"
          style={{
            fontFamily: "var(--font-body)",
            fontSize: "clamp(0.92rem, 0.86rem + 0.22vw, 1.16rem)",
            color: "var(--theme-fg)",
          }}
        >
          <span
            aria-hidden="true"
            className="story-accent select-none"
            style={{
              fontFamily: "var(--font-tech)",
            }}
          >
            -
          </span>
          <LiquidText
            as="span"
            variant="body"
            reveal="line"
            once
            tone="neutral"
            engine="css"
            scrollRange={STORY_LIQUID_RANGE}
            text={item}
            className="story-fg m-0 font-normal leading-[1.6]"
            style={{
              fontFamily: "var(--font-body)",
              fontSize: "clamp(0.92rem, 0.86rem + 0.22vw, 1.16rem)",
            }}
          />
        </li>
      ))}
    </ul>
  );
}

export interface StoryActionLink {
  label: string;
  href?: string;
}

/**
 * Renders available action links as `PixelButton`s. Links without a real URL
 * are omitted cleanly (zero dead space or error UI in production) and log a
 * `console.warn` only in development; once a URL is supplied, the button
 * renders automatically.
 */
export function StoryActionRow({
  links,
  contextLabel,
}: {
  links: readonly StoryActionLink[];
  contextLabel: string;
}) {
  const validLinks = links.filter((link) => {
    const hasHref = Boolean(link.href?.trim());
    if (!hasHref && process.env.NODE_ENV === "development") {
      console.warn(
        `[CoverSheet:${contextLabel}] Omitted action link "${link.label}" because href is not provided yet.`
      );
    }
    return hasHref;
  });

  if (validLinks.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-3 pt-2">
      {validLinks.map((link) => (
        <PixelButton key={link.label} label={link.label} href={link.href} />
      ))}
    </div>
  );
}

/**
 * Minimal underlined text links for editorial footers (no button chrome).
 * When `href` is not provided yet, renders a subtle disabled underlined label
 * so the layout stays visually balanced and testable (emitting a dev-only
 * `console.warn`), and becomes a live `<a>` automatically once `href` is set.
 */
export function StoryUnderlineLinks({
  links,
  contextLabel,
  className = "",
}: {
  links: readonly StoryActionLink[];
  contextLabel: string;
  className?: string;
}) {
  if (links.length === 0) return null;

  return (
    <div className={`flex flex-wrap items-center gap-6 ${className}`.trim()}>
      {links.map((link) => {
        const href = link.href?.trim();
        if (!href) {
          if (process.env.NODE_ENV === "development") {
            console.warn(
              `[CoverSheet:${contextLabel}] Link "${link.label}" has no href yet; rendering visual placeholder.`
            );
          }
          return (
            <span
              key={link.label}
              aria-disabled="true"
              title="URL pending"
              className="story-muted select-none underline underline-offset-4 opacity-60"
              style={{
                fontFamily: "var(--font-tech)",
                fontSize: "clamp(0.88rem, 0.82rem + 0.25vw, 1.05rem)",
              }}
            >
              {link.label}
            </span>
          );
        }

        const isExternal = /^https?:\/\//i.test(href);
        return (
          <a
            key={link.label}
            href={href}
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noopener noreferrer" : undefined}
            className="story-fg underline underline-offset-4 transition-opacity duration-200 hover:opacity-70"
            style={{
              fontFamily: "var(--font-tech)",
              fontSize: "clamp(0.88rem, 0.82rem + 0.25vw, 1.05rem)",
            }}
          >
            {link.label}
          </a>
        );
      })}
    </div>
  );
}

/**
 * Tokenizes `*italic*` spans into per-word `data-liquid-part=""` elements so
 * `useLiquidClickReveal` can reveal or fuse custom editorial blocks.
 */
export function LiquidWords({ text }: { text: string }) {
  const tokens = text.split(/(\*[^*]+\*)/g);
  const words: { word: string; italic: boolean }[] = [];

  for (const token of tokens) {
    if (!token) continue;
    const isItalic =
      token.length >= 3 && token.startsWith("*") && token.endsWith("*");
    const content = isItalic ? token.slice(1, -1) : token;
    for (const part of content.split(/\s+/).filter(Boolean)) {
      words.push({ word: part, italic: isItalic });
    }
  }

  return (
    <>
      {words.map((item, index) => (
        <Fragment key={`${item.word}-${index}`}>
          <span data-liquid-part="" className="inline-block">
            {item.italic ? (
              <em className="liquid-text-italic">{item.word}</em>
            ) : (
              item.word
            )}
          </span>
          {index < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </>
  );
}

export interface StoryQuoteProps {
  /** One or more quote lines; supports `*italic*` emphasis via `LiquidWords`. */
  quoteLines: readonly string[];
  /** Optional accent caption below the quote; supports `*italic*` emphasis. */
  attribution?: string;
}

/**
 * Click-to-reveal centered editorial quote block with top `StoryDivider`.
 * Designed for closing principles or featured takeaways across stories.
 */
export function StoryQuote({ quoteLines, attribution }: StoryQuoteProps) {
  return (
    <div className={`${STORY_CONTAINER_CLASS} py-12 sm:py-16 md:py-20`}>
      <StoryDivider />
      <div className="pt-12 sm:pt-16 md:pt-20">
        <StoryClickReveal className="mx-auto max-w-[46rem]">
          <div className="flex flex-col items-center gap-5 text-center sm:gap-6">
            <blockquote
              className="story-fg m-0 font-bold tracking-[-0.025em] leading-[1.14]"
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "clamp(1.5rem, 1.15rem + 1.3vw, 2.75rem)",
                textWrap: "balance",
              }}
            >
              {quoteLines.map((line, index) => (
                <Fragment key={`${line}-${index}`}>
                  {index > 0 && <br />}
                  <LiquidWords text={line} />
                </Fragment>
              ))}
            </blockquote>
            {attribution && (
              <p
                className="story-accent m-0 whitespace-nowrap italic"
                style={{
                  fontFamily: "var(--font-editorial)",
                  fontSize: "clamp(0.68rem, 2.15vw, 1.5rem)",
                  lineHeight: 1.35,
                }}
              >
                <LiquidWords text={attribution} />
              </p>
            )}
          </div>
        </StoryClickReveal>
      </div>
    </div>
  );
}

export interface StoryClosingFooterProps {
  projectTitle: string;
  projectLinks?: readonly StoryActionLink[];
  summary?: string;
  ctaHeading?: string;
  contactLinks?: readonly StoryActionLink[];
  closingNote?: string;
}

/**
 * Reusable editorial closing footer shared across all project `CoverSheet`
 * stories. Automatically provides the default CTA heading, contact links, and
 * project-scoped closing note when not overridden by a story.
 */
export function StoryClosingFooter({
  projectTitle,
  projectLinks = [],
  summary,
  ctaHeading = "Let's build something *together*.",
  contactLinks = DEFAULT_WORK_CONTACT_LINKS,
  closingNote,
}: StoryClosingFooterProps) {
  const resolvedClosingNote =
    closingNote ??
    `Hiring, collaborating, or have feedback on ${projectTitle}?\nI'd ❤️ love to hear from *you*.`;

  return (
    <footer
      className={`${STORY_CONTAINER_CLASS} pt-6 pb-24 sm:pt-8 sm:pb-28 md:pb-32`}
    >
      <div className="flex flex-col gap-12 pt-4 sm:gap-16 sm:pt-6">
        <div className="mx-auto flex max-w-full flex-col items-center gap-4 text-center">
          <LiquidText
            as="h2"
            variant="headline"
            reveal="line"
            once
            tone="neutral"
            engine="auto"
            scrollRange={{ start: 0.98, end: 0.88 }}
            text={projectTitle}
            className="story-accent m-0 font-bold tracking-[-0.02em]"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(1.35rem, 1.1rem + 0.9vw, 1.85rem)",
            }}
          />
          {projectLinks.length > 0 && (
            <StoryUnderlineLinks
              contextLabel={projectTitle}
              className="justify-center"
              links={projectLinks}
            />
          )}
          {summary && (
            <LiquidText
              as="p"
              variant="body"
              reveal="line"
              once
              tone="neutral"
              engine="css"
              scrollRange={{ start: 0.98, end: 0.88 }}
              text={summary}
              className="story-muted m-0 whitespace-nowrap font-normal leading-[1.6]"
              style={{
                fontFamily: "var(--font-body)",
                fontSize: "clamp(0.6rem, 2.35vw, 1.02rem)",
              }}
            />
          )}
        </div>

        <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          <LiquidText
            as="p"
            variant="headline"
            reveal="line"
            once
            tone="neutral"
            engine="auto"
            scrollRange={{ start: 0.98, end: 0.88 }}
            text={ctaHeading}
            className="story-accent m-0 font-bold tracking-[-0.02em]"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(1.25rem, 1.05rem + 0.7vw, 1.65rem)",
            }}
          />

          <StoryUnderlineLinks
            contextLabel={`${projectTitle} Contact`}
            className="justify-center sm:justify-end"
            links={contactLinks}
          />
        </div>

        <div className="mx-auto max-w-full text-center">
          <LiquidText
            as="p"
            variant="body"
            reveal="line"
            once
            tone="neutral"
            engine="css"
            scrollRange={{ start: 0.98, end: 0.88 }}
            text={resolvedClosingNote}
            className="story-muted m-0 whitespace-nowrap font-normal leading-[1.6]"
            style={{
              fontFamily: "var(--font-body)",
              fontSize: "clamp(0.62rem, 2.25vw, 0.98rem)",
            }}
          />
        </div>
      </div>
    </footer>
  );
}
