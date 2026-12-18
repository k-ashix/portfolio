import { Fragment } from "react";
import type { CSSProperties, ReactNode } from "react";
import { PixelButton } from "@/app/components/Button";
import { LiquidText } from "@/app/components/LiquidText";
import { MediaFrame } from "@/app/components/MediaFrame";
import { Tooltip } from "@/app/components/Tooltip";
import { DEFAULT_WORK_CONTACT_LINKS } from "../workLinks";
import { WorkLinkIconRow } from "../WorkLinkIcons";
import { StoryClickReveal } from "./StoryClickReveal";
import "./StoryLayout.css";

/**
 * Shared editorial container matching `EngineeringSheetFrame` breakpoints on
 * mobile/tablet, capped cleanly on desktop (`1240px`) with right-side clearance
 * for `CoverSheetRail`.
 */
export const STORY_CONTAINER_CLASS =
  "mx-auto w-full max-w-[1140px] px-5 sm:px-8 md:px-10 lg:pl-10 lg:pr-16 xl:max-w-[1220px] xl:pr-20 2xl:max-w-[1260px]";

/**
 * Uniform block reveal window inside `CoverSheet`: every heading, paragraph,
 * and bullet item sharpens cleanly and settles by 72% down the viewport so
 * reading-zone text is always razor-sharp.
 */
const STORY_LIQUID_RANGE = { start: 0.96, end: 0.72 } as const;

const STORY_SECTION_PADDING = "py-6 sm:py-8 md:py-9 lg:py-10";
const STORY_SECTION_INNER = "flex flex-col gap-5 pt-6 sm:gap-6 sm:pt-7 md:pt-8";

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

export function StoryHeadingBlock({
  eyebrow,
  heading,
}: {
  eyebrow?: string;
  heading: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      {eyebrow && (
        <LiquidText
          as="span"
          variant="caption"
          reveal="line"
          once
          tone="neutral"
          engine="css"
          scrollRange={STORY_LIQUID_RANGE}
          text={eyebrow}
          className="story-muted m-0 block uppercase tracking-[0.14em]"
          style={{
            fontFamily: "var(--font-tech)",
            fontSize: "clamp(0.72rem, 0.66rem + 0.18vw, 0.88rem)",
            lineHeight: 1.2,
          }}
        />
      )}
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
          textWrap: "balance",
        }}
      />
    </div>
  );
}

export interface StoryChapterProps {
  eyebrow?: string;
  heading: string;
  /** Optional supporting lead line directly under the chapter heading. */
  lead?: string;
  /** Expands the body beyond `70ch` when hosting multi-column grids. */
  wide?: boolean;
  children: ReactNode;
}

/**
 * Unified top-heading editorial chapter (`eyebrow` -> `h2` -> content below),
 * matching `StoryTwoColumnChapter` and `StoryMediaSplitChapter` across every
 * breakpoint from mobile through desktop.
 */
export function StoryChapter({
  eyebrow,
  heading,
  lead,
  wide = false,
  children,
}: StoryChapterProps) {
  return (
    <div className={`${STORY_CONTAINER_CLASS} ${STORY_SECTION_PADDING}`}>
      <StoryDivider />
      <div className={STORY_SECTION_INNER}>
        <StoryHeadingBlock eyebrow={eyebrow} heading={heading} />
        {lead && (
          <div className="max-w-[70ch]">
            <StoryParagraph>{lead}</StoryParagraph>
          </div>
        )}
        <div
          className={`flex flex-col gap-4 sm:gap-5 ${wide ? "max-w-none" : "max-w-[70ch]"}`}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

export interface StoryTwoColumnChapterProps {
  eyebrow?: string;
  heading: string;
  /** Optional intro paragraph directly below the chapter heading. */
  lead?: string;
  left: ReactNode;
  right: ReactNode;
}

/**
 * Full-width editorial chapter with a top heading and two equal side-by-side
 * columns starting at tablet (`md:` 768px+), stacking cleanly on mobile.
 *
 * Story convention: for non-chronological two-column chapters, place the
 * denser/more detailed column on `left` and the lighter column on `right`.
 */
export function StoryTwoColumnChapter({
  eyebrow,
  heading,
  lead,
  left,
  right,
}: StoryTwoColumnChapterProps) {
  return (
    <div className={`${STORY_CONTAINER_CLASS} ${STORY_SECTION_PADDING}`}>
      <StoryDivider />
      <div className={STORY_SECTION_INNER}>
        <StoryHeadingBlock eyebrow={eyebrow} heading={heading} />
        {lead && (
          <div className="max-w-[70ch]">
            <StoryParagraph>{lead}</StoryParagraph>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 sm:gap-8 md:grid-cols-2 md:gap-10 lg:gap-12 xl:gap-16">
          <div className="flex min-w-0 flex-col gap-4 sm:gap-5">{left}</div>
          <div className="flex min-w-0 flex-col gap-4 sm:gap-5">{right}</div>
        </div>
      </div>
    </div>
  );
}

export function StoryParagraph({
  children,
  singleLine = false,
  className = "",
}: {
  children: string;
  singleLine?: boolean;
  className?: string;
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
      once
      tone="neutral"
      engine="css"
      scrollRange={STORY_LIQUID_RANGE}
      text={children}
      className={`story-fg m-0 font-normal leading-[1.68] ${className}`.trim()}
      style={{
        fontFamily: "var(--font-body)",
        fontSize: "clamp(0.95rem, 0.88rem + 0.24vw, 1.18rem)",
        textWrap: "pretty",
      }}
    />
  );
}

/**
 * Larger narrative emphasis beat inside a `StoryChapter` (`board` for words
 * written on a board in editorial serif, `spoken` for sharp dialogue callouts).
 */
export function StoryCallout({
  children,
  variant = "board",
}: {
  children: string;
  variant?: "board" | "spoken";
}) {
  const isBoard = variant === "board";

  return (
    <LiquidText
      as="p"
      variant="lead"
      reveal="line"
      once
      tone="neutral"
      engine="css"
      scrollRange={STORY_LIQUID_RANGE}
      text={children}
      className={`story-fg m-0 ${isBoard ? "font-normal leading-[1.35]" : "font-bold tracking-[-0.015em] leading-[1.2]"}`}
      style={{
        fontFamily: isBoard ? "var(--font-body)" : "var(--font-display)",
        fontSize: isBoard
          ? "clamp(1.06rem, 0.96rem + 0.38vw, 1.36rem)"
          : "clamp(1.08rem, 0.98rem + 0.38vw, 1.38rem)",
        textWrap: "balance",
      }}
    />
  );
}

/**
 * Editorial pull-quote inside a `StoryChapter`, separated by ~2 lines of space.
 */
export function StoryInlineQuote({
  children,
  href,
  align = "responsive",
}: {
  children: string;
  href?: string;
  align?: "responsive" | "center";
}) {
  const alignClass =
    align === "center" ? "text-center" : "text-center md:text-left";
  const resolvedHref = href?.trim();
  const isExternal = resolvedHref ? /^https?:\/\//i.test(resolvedHref) : false;

  const text = (
    <LiquidText
      as="p"
      variant="lead"
      reveal="line"
      once
      tone="neutral"
      engine="css"
      scrollRange={STORY_LIQUID_RANGE}
      text={children}
      className={`story-accent m-0 italic leading-[1.35] ${resolvedHref ? "inline underline decoration-[1.5px] underline-offset-4" : ""}`.trim()}
      style={{
        fontFamily: "var(--font-editorial)",
        fontSize: "clamp(1.25rem, 1.08rem + 0.58vw, 1.78rem)",
        textWrap: "balance",
      }}
    />
  );

  return (
    <blockquote className={`m-0 mt-5 sm:mt-7 ${alignClass}`}>
      {resolvedHref ? (
        <a
          href={resolvedHref}
          target={isExternal ? "_blank" : undefined}
          rel={isExternal ? "noopener noreferrer" : undefined}
          className="story-accent inline-block text-inherit no-underline transition-[opacity,background-color] duration-200 hover:opacity-75 focus:outline-none focus:shadow-none focus-visible:bg-[var(--theme-btn-focus-bg)] focus-visible:outline-none focus-visible:shadow-none"
        >
          {text}
        </a>
      ) : (
        text
      )}
    </blockquote>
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
  align?: "left" | "right";
  mediaStyle?: CSSProperties;
  children: ReactNode;
}

/**
 * Full-width alternating 2-column chapter (`text` + `image & action links`)
 * with the section headline spanning above both columns. Omits `MediaFrame`
 * cleanly when `imageSrc` is not set (zero dead space).
 */
export function StoryMediaSplitChapter({
  heading,
  status,
  imageSrc,
  imageAlt,
  links,
  align = "left",
  mediaStyle,
  children,
}: StoryMediaSplitChapterProps) {
  const isMediaFirst = align === "right";
  const hasImage = Boolean(imageSrc?.trim());

  return (
    <div className={`${STORY_CONTAINER_CLASS} ${STORY_SECTION_PADDING}`}>
      <StoryDivider />
      <div className={STORY_SECTION_INNER}>
        <StoryHeadingBlock heading={heading} />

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
            <StoryActionRow links={links} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function StorySubheading({ children }: { children: string }) {
  return (
    <LiquidText
      as="p"
      variant="caption"
      reveal="line"
      once
      tone="neutral"
      engine="css"
      scrollRange={STORY_LIQUID_RANGE}
      text={children}
      className="story-accent m-0 pt-1 uppercase tracking-[0.12em]"
      style={{
        fontFamily: "var(--font-tech)",
        fontSize: "clamp(0.75rem, 0.7rem + 0.18vw, 0.92rem)",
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
          className="flex gap-3 leading-[1.64]"
          style={{
            fontFamily: "var(--font-body)",
            fontSize: "clamp(0.95rem, 0.88rem + 0.24vw, 1.18rem)",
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
            className="story-fg m-0 font-normal leading-[1.64]"
            style={{
              fontFamily: "var(--font-body)",
              fontSize: "clamp(0.95rem, 0.88rem + 0.24vw, 1.18rem)",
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
 * are omitted cleanly (zero dead space or error UI in production); once a URL
 * is supplied, the button renders automatically.
 */
export function StoryActionRow({
  links,
}: {
  links: readonly StoryActionLink[];
}) {
  const validLinks = links.filter((link) => Boolean(link.href?.trim()));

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
 * so the layout stays visually balanced, and becomes a live `<a>` automatically
 * once `href` is set.
 */
export function StoryUnderlineLinks({
  links,
  className = "",
}: {
  links: readonly StoryActionLink[];
  className?: string;
}) {
  if (links.length === 0) return null;

  return (
    <div
      className={`flex flex-wrap items-center gap-x-6 gap-y-2 ${className}`.trim()}
    >
      {links.map((link) => {
        const href = link.href?.trim();
        if (!href) {
          return (
            <Tooltip key={link.label} label="URL pending">
              <span
                className="story-muted inline-flex min-h-7 select-none items-center py-1 underline underline-offset-4 opacity-80"
                style={{
                  fontFamily: "var(--font-tech)",
                  fontSize: "clamp(0.88rem, 0.82rem + 0.25vw, 1.05rem)",
                }}
              >
                {link.label}
              </span>
            </Tooltip>
          );
        }

        const isExternal = /^https?:\/\//i.test(href);
        return (
          <a
            key={link.label}
            href={href}
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noopener noreferrer" : undefined}
            className="story-fg inline-flex min-h-7 items-center py-1 underline underline-offset-4 transition-[opacity,background-color] duration-200 hover:opacity-70 focus:outline-none focus:shadow-none focus-visible:bg-[var(--theme-btn-focus-bg)] focus-visible:outline-none focus-visible:shadow-none"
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
    <div className={`${STORY_CONTAINER_CLASS} py-8 sm:py-10 md:py-12`}>
      <StoryDivider />
      <div className="pt-8 sm:pt-10 md:pt-12">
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
