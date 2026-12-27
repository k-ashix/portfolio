import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import { MediaSeam } from "./MediaSeam";
import "./MediaFrame.css";

// --- PUBLIC TYPES ---

export type MediaFrameFit = "cover" | "natural";
export type MediaFrameCorners = "sharp" | "natural";
export type MediaFramePosition = "center" | "shift-right" | "trim-top";

export interface MediaFrameProps {
  /** Image source URL. Omit to render `fallback` or an outline-only placeholder. */
  src?: string;
  /** Accessible alt text when `src` is provided. */
  alt?: string;
  /** Responsive sizes hint passed to `next/image`. */
  sizes?: string;
  /** Tailwind aspect-ratio utility class used when `fit="cover"`. Defaults to `"aspect-[4/3]"`. */
  aspectClassName?: string;
  /**
   * Sizing mode:
   * - `"cover"` (default): fixed `aspectClassName` box with `object-fit: cover` for `About` and `Engineering` `Sheet` cards.
   * - `"natural"`: uncropped natural aspect ratio (`width: 100%; height: auto`) so `CoverSheet` story screenshots
   *   keep their full content regardless of image dimensions.
   */
  fit?: MediaFrameFit;
  /**
   * Corner treatment:
   * - `"sharp"` (default): enforces the portfolio's `0px` sharp-corner theme. When paired with `fit="natural"`,
   *   trims ~3% uniformly via `--media-sharp-scale` (`1.06`) inside `overflow: hidden` so external PNGs with
   *   baked-in rounded corners adapt cleanly to crisp `0px` corners without cropping into UI or altering aspect ratio.
   * - `"natural"`: leaves the image unscaled (`scale(1)`) so any baked-in PNG corner radius remains untouched.
   */
  corners?: MediaFrameCorners;
  /**
   * Optional framing preset for `fit="natural"` + `corners="sharp"` images with
   * baked-in padding or edge fade (replaces fragile inline CSS custom properties).
   */
  position?: MediaFramePosition;
  /** Optional fallback node rendered when `src` is omitted. */
  fallback?: ReactNode;
  /**
   * Opt-in rising-curtain `MediaSeam` reveal.
   * Currently scoped to `Engineering` and `CoverSheet` ("Read More") only;
   * may expand in future, never `Hero` or `SphereShowcase`.
   */
  seam?: boolean;
  className?: string;
  style?: CSSProperties;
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
  fit = "cover",
  corners = "sharp",
  position = "center",
  fallback,
  seam = false,
  className,
  style,
}: MediaFrameProps) {
  if (src) {
    if (fit === "natural") {
      const imageNode = (
        <Image
          src={src}
          alt={alt}
          width={0}
          height={0}
          sizes={sizes}
          className="h-auto w-full object-contain"
        />
      );

      return (
        <div
          data-media-fit="natural"
          data-media-corners={corners}
          data-media-position={position !== "center" ? position : undefined}
          style={style}
          className={`media-frame-surface relative w-full overflow-hidden ${className ?? ""}`}
        >
          {seam ? (
            <MediaSeam prewarmSrc={src}>{imageNode}</MediaSeam>
          ) : (
            imageNode
          )}
        </div>
      );
    }

    const coverImageNode = (
      <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" />
    );

    return (
      <div
        data-media-fit="cover"
        data-media-corners={corners}
        className={`media-frame-surface relative w-full overflow-hidden ${aspectClassName} ${className ?? ""}`}
      >
        {seam ? (
          <MediaSeam prewarmSrc={src} fill>
            {coverImageNode}
          </MediaSeam>
        ) : (
          coverImageNode
        )}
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
