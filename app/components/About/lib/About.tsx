import { PaperTexture } from "@/app/components/ui/PaperTexture";
import { TextReveal } from "@/app/components/TextReveal";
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
      <div
        {...aboutTargets.titleBand}
        className="about-title-strip relative z-10 flex w-full items-center justify-center px-5 py-2.5 sm:px-8 sm:py-3"
      >
        <div id="about-heading" className="relative z-10">
          <TextReveal
            as="h2"
            text={mergedCopy.title}
            className="about-title text-center"
          />
        </div>
      </div>

      {/* Foreground stage matches Hero height above PaperTexture */}
      <div
        {...aboutTargets.stage}
        className="about-stage relative z-10 flex min-h-dvh w-full flex-col justify-center px-5 py-10 sm:px-8 sm:py-12"
      >
        <div className="relative z-10 mx-auto flex w-full max-w-[1320px] flex-col gap-10 sm:gap-12">
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] lg:gap-12">
            <div {...aboutTargets.media}>
              <AboutMediaFrame media={media} />
            </div>

            <div className="flex flex-col justify-between gap-8 py-1 sm:py-2">
              <div
                {...aboutTargets.copy}
                className="flex flex-col gap-5 sm:gap-6"
              >
                <TextReveal
                  as="p"
                  splitBy="words"
                  text={mergedCopy.headlineLines.join(" ")}
                  className="about-headline"
                />

                <p className="about-subtext m-0 text-lg font-normal tracking-[0.01em] sm:text-xl">
                  {mergedCopy.subtext}
                </p>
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
