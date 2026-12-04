import type { ReactNode } from "react";
import Image from "next/image";
import "./MediaFrame.css";

// --- PUBLIC TYPES ---

export interface MediaFrameProps {
  /** Image source URL. Omit to render `fallback` or an outline-only placeholder. */
  src?: string;
  /** Accessible alt text when `src` is provided. */
  alt?: string;
  /** Responsive sizes hint passed to `next/image`. */
  sizes?: string;
  /** Tailwind aspect-ratio utility class. Defaults to `"aspect-[4/3]"`. */
  aspectClassName?: string;
  /** Optional fallback node rendered when `src` is omitted. */
  fallback?: ReactNode;
  className?: string;
}

// --- PUBLIC TYPES (END) ---

/**
 * Sharp-cornered (`0px` radius, `1px` border matching `.navbar-frame`) media
 * container. Renders an optimized image when `src` is provided, a custom
 * `fallback` if given, or an outline-only transparent placeholder otherwise.
 */
export function MediaFrame({
  src,
  alt = "",
  sizes = "(min-width: 1024px) 42vw, 90vw",
  aspectClassName = "aspect-[4/3]",
  fallback,
  className,
}: MediaFrameProps) {
  if (src) {
    return (
      <div
        className={`media-frame-surface relative w-full overflow-hidden ${aspectClassName} ${className ?? ""}`}
      >
        <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" />
      </div>
    );
  }

  if (fallback) {
    return <div className={`w-full ${className ?? ""}`}>{fallback}</div>;
  }

  return (
    <div
      aria-hidden="true"
      className={`media-frame-surface relative w-full overflow-hidden ${aspectClassName} ${className ?? ""}`}
    />
  );
}
