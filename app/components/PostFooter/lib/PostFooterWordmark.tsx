"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  ASHIX_FRAME_PAD_X,
  ASHIX_FRAME_PAD_Y,
  ASHIX_TEXT_Y,
  ASHIX_WORDMARK_TEXT,
  DEFAULT_ASHIX_FRAME,
  POST_FOOTER_GRID_CELL,
  POST_FOOTER_STAGE_HEIGHT,
  POST_FOOTER_STAGE_VIEWBOX,
  POST_FOOTER_STAGE_WIDTH,
  type FrameMetrics,
} from "./ashixWordmark";
import { INK_DISPLACEMENT_SCALE, PointerInkController } from "./pointerInk";

interface PostFooterWordmarkProps {
  label?: string;
  isActive?: boolean;
}

export function PostFooterWordmark({
  label = ASHIX_WORDMARK_TEXT,
  isActive = true,
}: PostFooterWordmarkProps) {
  const uid = useId().replace(/:/g, "");
  const dotsPatternId = `post-footer-dots-${uid}`;
  // Re-enable if parametric grid lines are restored in the future:
  // const gridPatternId = `post-footer-grid-${uid}`;
  const filterId = `post-footer-ink-filter-${uid}`;
  const clipId = `post-footer-ink-clip-${uid}`;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const outlineTextRef = useRef<SVGTextElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const pulseLayerRef = useRef<SVGGElement | null>(null);
  const coreCircleRef = useRef<SVGCircleElement | null>(null);
  const coreLobeRef = useRef<SVGCircleElement | null>(null);
  const pulseCircleRef = useRef<SVGCircleElement | null>(null);
  const displacementRef = useRef<SVGFEDisplacementMapElement | null>(null);
  const inkControllerRef = useRef<PointerInkController | null>(null);

  const [frame, setFrame] = useState<FrameMetrics>(DEFAULT_ASHIX_FRAME);

  // Snap edge crosshairs directly to Jost 900's rendered getBBox() when active
  useEffect(() => {
    if (!isActive) return;
    let cancelled = false;

    const syncFrameToText = () => {
      const textEl = outlineTextRef.current;
      if (!textEl || cancelled) return;
      const bbox = textEl.getBBox();
      if (bbox.width <= 0 || bbox.height <= 0) return;

      const tightTop = bbox.y + bbox.height * 0.14;
      const tightBottom = bbox.y + bbox.height * 0.82;
      const tightHeight = tightBottom - tightTop;

      const leftX = Math.max(24, bbox.x - ASHIX_FRAME_PAD_X);
      const rightX = Math.min(
        POST_FOOTER_STAGE_WIDTH - 24,
        bbox.x + bbox.width + ASHIX_FRAME_PAD_X
      );

      const nextFrame: FrameMetrics = {
        x: leftX,
        y: tightTop - ASHIX_FRAME_PAD_Y,
        width: rightX - leftX,
        height: tightHeight + ASHIX_FRAME_PAD_Y * 2,
        midY: tightTop + tightHeight / 2,
      };
      setFrame((prev) =>
        Math.abs(prev.x - nextFrame.x) < 0.25 &&
        Math.abs(prev.y - nextFrame.y) < 0.25 &&
        Math.abs(prev.width - nextFrame.width) < 0.25 &&
        Math.abs(prev.height - nextFrame.height) < 0.25 &&
        Math.abs(prev.midY - nextFrame.midY) < 0.25
          ? prev
          : nextFrame
      );
    };

    syncFrameToText();
    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(syncFrameToText).catch(() => {});
    }

    const observer =
      typeof ResizeObserver !== "undefined" && containerRef.current
        ? new ResizeObserver(syncFrameToText)
        : null;
    if (containerRef.current) {
      observer?.observe(containerRef.current);
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [label, isActive]);

  useEffect(() => {
    const container = containerRef.current;
    const svg = svgRef.current;
    const pulseLayer = pulseLayerRef.current;
    const coreCircle = coreCircleRef.current;
    const coreLobeCircle = coreLobeRef.current;
    const pulseCircle = pulseCircleRef.current;
    if (
      !container ||
      !svg ||
      !pulseLayer ||
      !coreCircle ||
      !coreLobeCircle ||
      !pulseCircle
    ) {
      return;
    }

    const controller = new PointerInkController({
      container,
      svg,
      pulseLayer,
      coreCircle,
      coreLobeCircle,
      pulseCircle,
      displacementMap: displacementRef.current,
    });
    inkControllerRef.current = controller;

    const unmount = controller.mount();
    return () => {
      inkControllerRef.current = null;
      unmount();
    };
  }, []);

  useEffect(() => {
    inkControllerRef.current?.setStageActive(isActive);
  }, [isActive]);

  const crosshairs = [
    { cx: frame.x, cy: frame.midY },
    { cx: frame.x + frame.width, cy: frame.midY },
  ];

  const leadChars = label.slice(0, -1);
  const lastChar = label.slice(-1);
  const wordmarkContent = (
    <>
      <tspan>{leadChars}</tspan>
      <tspan style={{ letterSpacing: "0em" }}>{lastChar}</tspan>
    </>
  );

  return (
    <div
      ref={containerRef}
      className="footer-blueprint-stage"
      role="img"
      aria-label={label}
    >
      {/* Unified Parametric Layer Stack (Back -> Front):
          1. Center Dots inside each grid square
          2. Quiet Parametric Grid
          3. Two Orange Edge Crosshairs (getBBox-locked)
          4. Outlined Jost 900 ASHIX Wordmark */}
      <div className="footer-blueprint-layer" aria-hidden="true">
        <svg
          viewBox={POST_FOOTER_STAGE_VIEWBOX}
          preserveAspectRatio="xMidYMid meet"
          className="footer-blueprint-svg"
        >
          <defs>
            <pattern
              id={dotsPatternId}
              width={POST_FOOTER_GRID_CELL}
              height={POST_FOOTER_GRID_CELL}
              patternUnits="userSpaceOnUse"
            >
              <circle
                cx={POST_FOOTER_GRID_CELL / 2}
                cy={POST_FOOTER_GRID_CELL / 2}
                r="0.85"
                className="footer-blueprint-dot"
              />
            </pattern>

            {/* Re-enable if parametric grid lines are restored in the future:
            <pattern
              id={gridPatternId}
              width={POST_FOOTER_GRID_CELL}
              height={POST_FOOTER_GRID_CELL}
              patternUnits="userSpaceOnUse"
            >
              <path
                d={`M ${POST_FOOTER_GRID_CELL} 0 L 0 0 0 ${POST_FOOTER_GRID_CELL}`}
                className="footer-blueprint-grid-line"
              />
            </pattern>
            */}
          </defs>

          {/* 1. Dots strictly centered inside each grid square */}
          <rect
            x="0"
            y="0"
            width={POST_FOOTER_STAGE_WIDTH}
            height={POST_FOOTER_STAGE_HEIGHT}
            fill={`url(#${dotsPatternId})`}
          />

          {/* 2. Quiet parametric grid lines (disabled — keep dots only; may be re-enabled later)
          <rect
            x="0"
            y="0"
            width={POST_FOOTER_STAGE_WIDTH}
            height={POST_FOOTER_STAGE_HEIGHT}
            fill={`url(#${gridPatternId})`}
          />
          <line
            x1={POST_FOOTER_STAGE_WIDTH}
            y1="0"
            x2={POST_FOOTER_STAGE_WIDTH}
            y2={POST_FOOTER_STAGE_HEIGHT}
            className="footer-blueprint-grid-line"
          />
          <line
            x1="0"
            y1={POST_FOOTER_STAGE_HEIGHT}
            x2={POST_FOOTER_STAGE_WIDTH}
            y2={POST_FOOTER_STAGE_HEIGHT}
            className="footer-blueprint-grid-line"
          />
          */}

          {/* 3. Two orange edge crosshairs flanking ASHIX */}
          <g className="footer-blueprint-crosshairs">
            {crosshairs.map(({ cx, cy }, idx) => (
              <g key={idx}>
                <line x1={cx - 4.5} y1={cy} x2={cx + 4.5} y2={cy} />
                <line x1={cx} y1={cy - 4.5} x2={cx} y2={cy + 4.5} />
              </g>
            ))}
          </g>

          {/* 4. Topmost Outlined Jost 900 ASHIX Wordmark */}
          <text
            ref={outlineTextRef}
            x={POST_FOOTER_STAGE_WIDTH / 2}
            y={ASHIX_TEXT_Y}
            textAnchor="middle"
            dominantBaseline="central"
            className="footer-blueprint-wordmark footer-blueprint-outline"
          >
            {wordmarkContent}
          </text>
        </svg>
      </div>

      {/* Topmost Pointer-Driven Monochrome Ink Fill */}
      <div
        className="footer-blueprint-layer footer-blueprint-fill-layer"
        aria-hidden="true"
      >
        <svg
          ref={svgRef}
          viewBox={POST_FOOTER_STAGE_VIEWBOX}
          preserveAspectRatio="xMidYMid meet"
          className="footer-blueprint-svg"
        >
          <defs>
            <filter
              id={filterId}
              filterUnits="userSpaceOnUse"
              x="-160"
              y="-160"
              width={POST_FOOTER_STAGE_WIDTH + 320}
              height={POST_FOOTER_STAGE_HEIGHT + 320}
            >
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.028 0.036"
                numOctaves="3"
                seed="5"
                result="noise"
              />
              <feDisplacementMap
                ref={displacementRef}
                in="SourceGraphic"
                in2="noise"
                scale={INK_DISPLACEMENT_SCALE}
                xChannelSelector="R"
                yChannelSelector="G"
              />
              <feGaussianBlur stdDeviation="1.6" result="blurred" />
              <feComponentTransfer in="blurred" result="contrast">
                <feFuncA type="linear" slope="5.5" intercept="-0.65" />
              </feComponentTransfer>
            </filter>

            <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
              <text
                x={POST_FOOTER_STAGE_WIDTH / 2}
                y={ASHIX_TEXT_Y}
                textAnchor="middle"
                dominantBaseline="central"
                className="footer-blueprint-wordmark"
              >
                {wordmarkContent}
              </text>
            </clipPath>
          </defs>

          <g clipPath={`url(#${clipId})`}>
            <g
              ref={pulseLayerRef}
              filter={`url(#${filterId})`}
              style={{ opacity: 0 }}
            >
              <circle
                ref={pulseCircleRef}
                cx={0}
                cy={0}
                r={0}
                className="footer-blueprint-solid"
              />
            </g>
            <g filter={`url(#${filterId})`}>
              <circle
                ref={coreCircleRef}
                cx={0}
                cy={0}
                r={0}
                className="footer-blueprint-solid"
              />
            </g>
            <g filter={`url(#${filterId})`}>
              <circle
                ref={coreLobeRef}
                cx={0}
                cy={0}
                r={0}
                className="footer-blueprint-solid"
              />
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
}
