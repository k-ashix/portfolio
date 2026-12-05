/**
 * The gooey SVG filter: a Gaussian blur whose alpha is re-expanded by a
 * colour matrix. Blur alone would make glyphs grey and ghostly; amplifying
 * alpha after the blur makes them swell and fuse like liquid, which is the
 * part of the reference that actually reads as "melting text".
 *
 * One filter definition per element, because each element animates its own
 * stdDeviation. The stdDeviation is the blur unit itself — no scaling.
 *
 * The definitions live in one zero-size `<svg>` owned by the instance and
 * placed inside the element it animates. Nothing is appended to `<body>`: the
 * component adds no DOM outside what it renders and none that affects layout —
 * the container is absolutely positioned, 0×0, and pointer-transparent.
 *
 * The region is sized once per measurement, from the element's box and its
 * `3 ×` blur ceiling, which is the reference's own rule. That pad is what keeps
 * the blur from being clipped at the element's edges. Resizing the region every
 * frame to follow the current blur is correct but slower: Chromium re-allocates
 * the filter's render surface whenever the region moves, which costs more than
 * the area it saves (measured, not assumed).
 */

import { liquidMatrixValues, regionPadFor } from "./liquid-math";

const SVG_NS = "http://www.w3.org/2000/svg";
const BASE_MATRIX = "1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10";
/** Region the reference ships before it knows the element's size. */
const BASE_REGION = { x: "-20%", y: "-40%", width: "140%", height: "180%" };
/** Zero-size, out of flow, not hit-testable, not announced. */
const CONTAINER_STYLE =
  "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";

let uid = 0;

export interface LiquidFilter {
  /** `blur` is in blur units, which are also SVG stdDeviation pixels. */
  setBlur(blur: number, maxBlur: number): void;
  /**
   * Cache the element's box and size the region for `maxBlur`. Called when
   * measuring, so the per-frame path never touches layout.
   */
  setRegion(maxBlur: number): void;
  /** Drop the filter entirely, leaving the element untouched. */
  sharpen(): void;
}

/** Filter container for one instance. */
export interface LiquidDefs {
  create(element: HTMLElement): LiquidFilter;
  /** Remove the container and every definition in it. */
  destroy(): void;
}

/**
 * WebKit is handled with plain CSS blur: its SVG filter path on text is
 * slow and the alpha trick renders inconsistently. This mirrors the
 * reference, which swaps in a canvas renderer there.
 */
export function supportsLiquidFilter(): boolean {
  if (typeof window === "undefined") return false;
  const vendor = typeof navigator !== "undefined" ? navigator.vendor : "";
  if (vendor === "Apple Computer, Inc.") return false;
  return (
    typeof CSS !== "undefined" &&
    typeof CSS.supports === "function" &&
    CSS.supports("filter", "url(#liquid)")
  );
}

export function createLiquidDefs(root: HTMLElement): LiquidDefs {
  let host: SVGSVGElement | null = null;

  /** Created on first use: an instance that never comes near the viewport
   *  never adds an element at all. */
  const container = (): SVGSVGElement => {
    if (host && host.isConnected) return host;
    if (!host) {
      host = document.createElementNS(SVG_NS, "svg");
      host.setAttribute("class", "liquid-text__defs");
      host.setAttribute("aria-hidden", "true");
      host.setAttribute("focusable", "false");
      host.style.cssText = CONTAINER_STYLE;
    }
    // Re-attach if a re-render dropped a child it did not know about.
    root.append(host);
    return host;
  };

  return {
    create(element) {
      const svg = container();
      const id = `liquid-text-${++uid}`;

      const filter = document.createElementNS(SVG_NS, "filter");
      filter.setAttribute("id", id);
      filter.setAttribute("color-interpolation-filters", "sRGB");
      for (const [key, value] of Object.entries(BASE_REGION)) {
        filter.setAttribute(key, value);
      }

      const blur = document.createElementNS(SVG_NS, "feGaussianBlur");
      blur.setAttribute("in", "SourceGraphic");
      blur.setAttribute("stdDeviation", "0");
      blur.setAttribute("result", "b");

      const matrix = document.createElementNS(SVG_NS, "feColorMatrix");
      matrix.setAttribute("in", "b");
      matrix.setAttribute("type", "matrix");
      matrix.setAttribute("values", BASE_MATRIX);

      filter.append(blur, matrix);
      svg.append(filter);

      let painted = false;

      return {
        setBlur(value, maxBlur) {
          if (!painted) {
            element.style.filter = `url(#${id})`;
            painted = true;
          }
          blur.setAttribute("stdDeviation", value.toFixed(2));
          matrix.setAttribute("values", liquidMatrixValues(value, maxBlur));
        },
        setRegion(maxBlur) {
          const pad = regionPadFor(maxBlur);
          const width = Math.max(1, element.offsetWidth);
          const height = Math.max(1, element.offsetHeight);
          filter.setAttribute("x", (-pad / width).toFixed(4));
          filter.setAttribute("width", (1 + (2 * pad) / width).toFixed(4));
          filter.setAttribute("y", (-pad / height).toFixed(4));
          filter.setAttribute("height", (1 + (2 * pad) / height).toFixed(4));
        },
        sharpen() {
          element.style.filter = "none";
          painted = false;
        },
      };
    },
    destroy() {
      host?.remove();
      host = null;
    },
  };
}
