import type { CSSProperties, ReactNode } from "react";
import {
  MediaFrame,
  type MediaFramePosition,
} from "@/app/components/MediaFrame";
import {
  renderStatusWithMetrics,
  STORY_CONTAINER_CLASS,
  StoryActionRow,
  StoryDivider,
  StoryHeadingBlock,
  StoryMutedLead,
  type StoryActionLink,
} from "./StoryLayout";

// --- WINDHAWK STORY-FIRST DESKTOP LAYOUT ---
// Keeps shared `StoryLayout.tsx` untouched for other stories.
//
// Mobile (< md) and tablet (md, 768px-1023px) preserve the exact approved
// stacked flow (`tabletSplitAboveImage` + `tabletSplitBelowImage` +
// `tabletCenterLead`). Only desktop (lg: / xl: / 2xl:) uses the 12-column
// `6 / 6` alternating Story-First spread (`right -> left -> right -> left`).
// Cases without images show a border-only `MediaFrame` placeholder on `lg+`
// only (`hidden lg:block`) so mobile and tablet stay completely unchanged.
//
// Rule: Before making ANY change that could affect mobile or tablet layout,
// stop and ask the user clearly in plain English:
// "This will also change the layout on mobile and tablet — are you sure you
// want to proceed?"
// --- WINDHAWK STORY-FIRST DESKTOP LAYOUT (END) ---

export interface WindhawkStoryFirstChapterProps {
  eyebrow?: string;
  heading: string;
  status: string;
  lead?: string;
  leadVariant?: "italic" | "bold";
  imageSrc?: string;
  imageAlt: string;
  secondaryImageSrc?: string;
  secondaryImageAlt?: string;
  align?: "left" | "right";
  links: readonly StoryActionLink[];
  mediaPosition?: MediaFramePosition;
  mediaStyle?: CSSProperties;
  details: {
    left: ReactNode;
    right: ReactNode;
  };
  note?: ReactNode;
}

export function WindhawkStoryFirstChapter({
  eyebrow,
  heading,
  status,
  lead,
  leadVariant = "bold",
  imageSrc,
  imageAlt,
  secondaryImageSrc,
  secondaryImageAlt,
  align = "right",
  links,
  mediaPosition = "center",
  mediaStyle,
  details,
  note,
}: WindhawkStoryFirstChapterProps) {
  const isMediaLeft = align === "left";
  const hasImage = Boolean(imageSrc?.trim());
  const hasSecondaryImage = Boolean(secondaryImageSrc?.trim());

  const mediaColumnClass = isMediaLeft
    ? "lg:col-start-1 lg:col-span-6 lg:row-start-2 lg:row-span-3 lg:flex lg:flex-col lg:gap-1 lg:self-center"
    : "lg:col-start-7 lg:col-span-6 lg:row-start-2 lg:row-span-3 lg:flex lg:flex-col lg:gap-1 lg:self-center";

  const leadAlignClass = isMediaLeft ? "lg:text-left" : "lg:text-right";

  return (
    <div className={`${STORY_CONTAINER_CLASS} py-6 sm:py-8 md:py-9 lg:py-10`}>
      <StoryDivider />
      <div className="flex flex-col gap-5 pt-6 sm:gap-6 sm:pt-7 md:pt-8">
        <StoryHeadingBlock eyebrow={eyebrow} heading={heading} />

        <div className="grid grid-cols-1 items-start gap-7 sm:gap-9 md:grid-cols-2 md:gap-x-8 md:gap-y-5 lg:grid-cols-12 lg:gap-x-10 lg:gap-y-6 xl:gap-x-14">
          <div className="contents">
            <div className="order-2 flex min-w-0 flex-col gap-4 pt-0 sm:gap-5 md:order-none md:col-span-2 md:row-start-2 md:grid md:grid-cols-2 md:items-start md:gap-8 md:pt-4 lg:contents">
              {details.left}
            </div>
          </div>

          <div className="contents">
            <div className={`contents ${mediaColumnClass}`}>
              {lead && (
                <div
                  className={`order-1 min-w-0 md:order-none md:col-span-2 md:row-start-1 md:text-center ${leadAlignClass}`}
                >
                  <StoryMutedLead variant={leadVariant}>{lead}</StoryMutedLead>
                </div>
              )}

              {hasImage ? (
                <div
                  className={`order-3 min-w-0 md:order-none md:col-span-2 md:row-start-3 lg:mx-0 lg:w-full lg:max-w-none ${
                    hasSecondaryImage
                      ? "grid w-full grid-cols-1 gap-3.5 sm:gap-4 md:grid-cols-2 lg:grid-cols-1 lg:gap-4"
                      : ""
                  }`.trim()}
                >
                  <MediaFrame
                    src={imageSrc}
                    alt={imageAlt}
                    fit="natural"
                    position={mediaPosition}
                    sizes="(min-width: 1280px) 640px, (min-width: 1024px) 48vw, 92vw"
                    seam
                    style={mediaStyle}
                    className="story-media-frameless"
                  />
                  {hasSecondaryImage && (
                    <MediaFrame
                      src={secondaryImageSrc}
                      alt={secondaryImageAlt ?? ""}
                      fit="natural"
                      sizes="(min-width: 1280px) 640px, (min-width: 1024px) 48vw, 92vw"
                      seam
                      className="story-media-frameless"
                    />
                  )}
                </div>
              ) : (
                <div className="hidden lg:block lg:w-full">
                  <MediaFrame aspectClassName="aspect-[16/10]" />
                </div>
              )}
            </div>

            <div className="order-4 flex min-w-0 max-w-[70ch] flex-col gap-3.5 sm:gap-4 md:order-none md:col-span-2 md:row-start-4 md:max-w-none md:grid md:grid-cols-2 md:items-start md:gap-8 lg:contents">
              {details.right}
            </div>
          </div>
        </div>

        {note && (
          <div className="min-w-0 max-w-[70ch] md:max-w-none">{note}</div>
        )}

        <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:pt-3">
          <StoryActionRow links={links} className="pt-0" />
          <span
            className="story-muted shrink-0 uppercase tracking-[0.12em] opacity-85"
            style={{
              fontFamily: "var(--font-tech)",
              fontSize: "clamp(0.68rem, 0.64rem + 0.14vw, 0.8rem)",
            }}
          >
            {renderStatusWithMetrics(status)}
          </span>
        </div>
      </div>
    </div>
  );
}
