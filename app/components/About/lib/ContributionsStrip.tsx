import Image from "next/image";
import type { ContributionItem } from "./aboutData";
import {
  ContributionAnchorLink,
  SelfContributionCell,
  UpcomingContributionCell,
} from "./ContributionCell";

interface ContributionsStripProps {
  label: string;
  items: readonly ContributionItem[];
}

function ContributionContent({ item }: { item: ContributionItem }) {
  return (
    <>
      {item.image && (
        <Image
          src={item.image.src}
          alt={item.image.alt}
          width={20}
          height={20}
          className="h-5 w-5 shrink-0 object-cover"
        />
      )}
      <span>{item.label}</span>
    </>
  );
}

export function ContributionsStrip({ label, items }: ContributionsStripProps) {
  return (
    <div className="about-contributions-surface w-full">
      <div className="about-contributions-divider border-b px-4 py-2.5 sm:px-6 md:py-3">
        <p className="about-contrib-label m-0 text-xs font-medium uppercase tracking-[0.14em]">
          {label}
        </p>
      </div>

      <ul
        aria-label={label}
        className="about-contrib-grid m-0 grid list-none grid-cols-2 p-0 sm:grid-cols-4 lg:grid-cols-8"
      >
        {items.map((item) => {
          const isExternal = item.href
            ? /^https?:\/\//i.test(item.href)
            : false;

          return (
            <li
              key={item.id}
              className="about-contrib-cell flex min-h-[3.25rem] md:min-h-[3.75rem] lg:min-h-[4rem] items-center justify-center"
            >
              {item.behavior === "upcoming" ? (
                <UpcomingContributionCell
                  revealLabel={item.revealLabel ?? "Soon"}
                />
              ) : item.behavior === "self" ? (
                <SelfContributionCell
                  label={item.label}
                  feedbackLabel={item.feedbackLabel ?? "Already here"}
                />
              ) : item.href ? (
                isExternal || !item.href.startsWith("#") ? (
                  <a
                    href={item.href}
                    target={isExternal ? "_blank" : undefined}
                    rel={isExternal ? "noopener noreferrer" : undefined}
                    className="about-contrib-link flex h-full w-full items-center justify-center gap-2 px-3 py-3 text-sm font-medium tracking-[0.01em] no-underline"
                  >
                    <ContributionContent item={item} />
                  </a>
                ) : (
                  <ContributionAnchorLink
                    href={item.href}
                    className="about-contrib-link flex h-full w-full items-center justify-center gap-2 px-3 py-3 text-sm font-medium tracking-[0.01em] no-underline"
                  >
                    <ContributionContent item={item} />
                  </ContributionAnchorLink>
                )
              ) : (
                <span className="about-contrib-link flex h-full w-full items-center justify-center gap-2 px-3 py-3 text-sm font-medium tracking-[0.01em]">
                  <ContributionContent item={item} />
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
