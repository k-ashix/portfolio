"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, Link2Icon } from "lucide-react";

interface SectionHeadingProps {
  id: string;
  anchorId: string;
  title: string;
  count?: number;
}

/**
 * Full-bleed section heading band matching the /about blueprint grid.
 * Draws an edge-to-edge bottom hairline and exposes a subtle copy-link anchor.
 */
export function SectionHeading({
  id,
  anchorId,
  title,
  count,
}: SectionHeadingProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = () => {
    const url = `${window.location.origin}${window.location.pathname}#${anchorId}`;
    window.history.replaceState(null, "", `#${anchorId}`);
    void navigator.clipboard?.writeText(url).catch(() => {});

    setCopied(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
      timerRef.current = null;
    }, 1500);
  };

  return (
    <div className="drafting-heading-band group w-full">
      <div className="drafting-rail px-4 py-3 sm:px-5">
        <div className="about-anchor-group inline-flex items-center gap-2">
          <h2 id={id} className="about-section-heading m-0">
            {title}
            {typeof count === "number" ? (
              <span className="about-section-count">({count})</span>
            ) : null}
          </h2>

          <button
            type="button"
            onClick={handleCopy}
            aria-label={
              copied ? `Copied link to ${title}` : `Copy link to ${title}`
            }
            className="about-anchor-btn"
            data-copied={copied ? "true" : undefined}
          >
            {copied ? (
              <CheckIcon className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Link2Icon className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
