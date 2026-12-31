import Link from "next/link";
import { PaperTexture } from "@/app/components/ui/PaperTexture";
import { TitleBand } from "@/app/components/TitleBand";
import {
  DEFAULT_ABOUT_COPY,
  DEFAULT_CONTRIBUTIONS,
  type AboutCopy,
  type AboutMedia,
  type ContributionItem,
} from "./aboutData";
import { AboutMediaFrame } from "./AboutMediaFrame";
import { AboutMotion } from "./AboutMotion";
import { aboutTargets } from "./aboutTargets";
import { ContributionsStrip } from "./ContributionsStrip";
import "./About.css";

// --- PUBLIC TYPES ---

export interface AboutProps {
  media?: AboutMedia;
  copy?: Partial<AboutCopy>;
  contributions?: readonly ContributionItem[];
  className?: string;
}

// --- PUBLIC TYPES (END) ---

function renderAccentPunctuation(text: string) {
  return text.split(/([,.])/).map((part, idx) =>
    part === "," || part === "." ? (
      <span key={idx} data-headline-ink="accent" className="about-since-dot">
        {part}
      </span>
    ) : (
      part
    )
  );
}

export function About({
  media,
  copy,
  contributions = DEFAULT_CONTRIBUTIONS,
  className,
}: AboutProps) {
  const mergedCopy: AboutCopy = {
    ...DEFAULT_ABOUT_COPY,
    ...copy,
  };

  return (
    <AboutMotion
      id="about"
      ariaLabelledBy="about-heading"
      className={`about-section relative isolate w-full ${className ?? ""}`}
    >
      <PaperTexture />

      {/* Compact full-width var(--theme-surface) strip sits above PaperTexture */}
      <TitleBand
        {...aboutTargets.titleBand}
        headingId="about-heading"
        text={mergedCopy.title}
      />

      {/* Foreground stage matches Hero height above PaperTexture */}
      <div
        {...aboutTargets.stage}
        className="about-stage relative z-10 flex min-h-svh w-full flex-col justify-center px-5 py-12 sm:px-8 sm:py-16 md:px-10 md:py-20"
      >
        <div className="relative z-10 mx-auto flex w-full max-w-[1320px] xl:max-w-[1400px] flex-col gap-12 sm:gap-14 lg:gap-16">
          <div className="grid grid-cols-1 items-center gap-8 sm:gap-10 md:gap-12 lg:grid-cols-[minmax(0,1.06fr)_minmax(0,0.94fr)] lg:gap-12 xl:gap-16">
            <div {...aboutTargets.media}>
              <AboutMediaFrame media={media} />
            </div>

            <div className="flex h-full flex-col justify-between gap-8 py-2 sm:py-4">
              <div
                {...aboutTargets.copy}
                className="flex flex-col gap-5 sm:gap-6"
              >
                <div className="about-headline flex flex-col gap-1.5 sm:gap-2">
                  <span
                    data-about-headline-line=""
                    data-headline-ink="muted"
                    className="about-headline-line about-headline-serif"
                  >
                    {mergedCopy.headlineLines[0]}
                  </span>
                  <span
                    data-about-headline-line=""
                    data-headline-ink="fg"
                    className="about-headline-line about-headline-italic"
                  >
                    {mergedCopy.headlineLines[1]}
                  </span>
                  <span
                    data-about-headline-line=""
                    data-headline-ink="fg"
                    className="about-headline-line about-headline-primary"
                  >
                    {renderAccentPunctuation(mergedCopy.headlineLines[2])}
                  </span>
                </div>

                <p className="about-subtext m-0 text-sm font-normal sm:text-[0.9375rem]">
                  {mergedCopy.subtext.endsWith(".") ? (
                    <>
                      {mergedCopy.subtext.slice(0, -1)}
                      <span className="about-since-dot">.</span>
                    </>
                  ) : (
                    mergedCopy.subtext
                  )}
                </p>

                <Link
                  href="/about"
                  className="about-more-link self-start no-underline"
                >
                  More about me
                  <svg
                    viewBox="0 0 12 12"
                    width="12"
                    height="12"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    aria-hidden="true"
                    className="shrink-0"
                  >
                    <path
                      d="M4.5 2.5L8 6L4.5 9.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </Link>
              </div>

              <div
                {...aboutTargets.since}
                className="about-since self-end flex items-end gap-2.5"
              >
                <p className="m-0 text-right text-[0.72rem] font-normal leading-[1.25] tracking-[0.04em] sm:text-[0.82rem]">
                  {mergedCopy.sinceLines.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </p>
                <span className="about-since-year font-bold tabular-nums leading-[0.82] tracking-[-0.03em]">
                  {mergedCopy.sinceYear.endsWith(".") ? (
                    <>
                      {mergedCopy.sinceYear.slice(0, -1)}
                      <span className="about-since-dot">.</span>
                    </>
                  ) : (
                    mergedCopy.sinceYear
                  )}
                </span>
              </div>
            </div>
          </div>

          <div {...aboutTargets.contributions}>
            <ContributionsStrip
              label={mergedCopy.contributionsLabel}
              items={contributions}
            />
          </div>
        </div>
      </div>
    </AboutMotion>
  );
}
