import {
  resolveHoverFieldOptions,
  type HoverFieldController,
  type HoverFieldOptions,
  type ResolvedHoverFieldOptions,
  type ResponsiveFieldDefaults,
} from "./config";
import {
  buildDotLayout,
  buildGridGeometry,
  buildGridPaths,
  type DotLayout,
} from "./geometry";
import {
  createDotPainter,
  mergeTrailPoint,
  resolveColor,
  type DotPainter,
  type Rgba,
  type TrailPoint,
} from "./paint";

const SVG_NS = "http://www.w3.org/2000/svg";

function responsiveDefaultsForWidth(width: number): ResponsiveFieldDefaults {
  if (width > 0 && width < 640) {
    return {
      columns: 2,
      columnSplit: 0.82,
      cellRatio: 0.36,
      perCell: 9,
      outerMarks: false,
      restColor: "var(--theme-field-dot-rest, rgba(250, 54, 0, 0.32))",
    };
  }
  if (width >= 640 && width < 1024) {
    return {
      columns: 2,
      columnSplit: 0.82,
      cellRatio: 0.65,
      perCell: 12,
      outerMarks: false,
      restColor: "var(--theme-field-dot-rest, rgba(250, 54, 0, 0.32))",
    };
  }
  return {};
}

/**
 * Mount the field directly onto an existing empty layer element.
 * Used by the React wrapper; not part of the public interface.
 */
export function mountHoverField(
  layer: HTMLElement,
  initialOptions?: HoverFieldOptions
): HoverFieldController {
  layer.setAttribute("aria-hidden", "true");
  layer.style.overflow = "hidden";
  layer.style.pointerEvents = "none";
  layer.style.contain = "layout paint";

  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.style.position = "absolute";
  svg.style.inset = "0";
  svg.style.display = "block";

  const linePath = document.createElementNS(SVG_NS, "path");
  linePath.setAttribute("fill", "none");
  linePath.setAttribute("shape-rendering", "crispEdges");

  const markPath = document.createElementNS(SVG_NS, "path");
  markPath.setAttribute("fill", "none");
  markPath.setAttribute("shape-rendering", "crispEdges");

  svg.append(linePath, markPath);

  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.position = "absolute";
  canvas.style.display = "none";

  const probe = document.createElement("span");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText =
    "position:absolute;width:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none";

  layer.append(canvas, svg, probe);

  let rawOptions: HoverFieldOptions | undefined = initialOptions;
  let resolved: ResolvedHoverFieldOptions = resolveHoverFieldOptions(
    rawOptions,
    responsiveDefaultsForWidth(layer.clientWidth)
  );
  let width = 0;
  let height = 0;
  let painter: DotPainter | null = null;
  let frameId = 0;
  let initialRebuildRafId = 0;
  let pendingPointer: { x: number; y: number } | null = null;
  let visible = true;
  let themeDirty = false;
  let destroyed = false;
  let pointerListening = false;
  let dprQuery: MediaQueryList | null = null;
  const trail: TrailPoint[] = [];

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fineHover = window.matchMedia("(hover: hover) and (pointer: fine)");

  function isInteractive(): boolean {
    return width >= 1024 && fineHover.matches && !reducedMotion.matches;
  }

  function syncPointerListener() {
    const shouldListen = !destroyed && isInteractive();
    if (shouldListen && !pointerListening) {
      window.addEventListener("pointermove", onPointerMove, {
        capture: true,
        passive: true,
      });
      pointerListening = true;
    } else if (!shouldListen && pointerListening) {
      window.removeEventListener("pointermove", onPointerMove, {
        capture: true,
      });
      pointerListening = false;
    }
  }

  function cancelFrame() {
    if (frameId !== 0) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }
  }

  function requestFrame() {
    if (frameId === 0 && !destroyed && painter !== null && isInteractive()) {
      frameId = requestAnimationFrame(onFrame);
    }
  }

  function onFrame(now: number) {
    frameId = 0;
    if (destroyed || painter === null || !isInteractive()) return;

    const dots = resolved.dots;
    const reach = dots.reach;

    if (pendingPointer !== null) {
      const { x: clientX, y: clientY } = pendingPointer;
      pendingPointer = null;

      const rect = layer.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && width > 0 && height > 0) {
        const scaleX = width / rect.width;
        const scaleY = height / rect.height;
        const localX = (clientX - rect.left) * scaleX - painter.canvasLeft;
        const localY = (clientY - rect.top) * scaleY - painter.canvasTop;

        if (
          localX > -reach &&
          localX < painter.canvasWidth + reach &&
          localY > -reach &&
          localY < painter.canvasHeight + reach
        ) {
          mergeTrailPoint(trail, localX, localY, now, reach);
        }
      }
    }

    const moving = painter.step(now, trail, dots.trail * 1000);
    if (pendingPointer !== null || trail.length > 0 || moving) requestFrame();
  }

  function onPointerMove(event: PointerEvent) {
    if (destroyed || !visible || !isInteractive()) return;
    const parentStyle = layer.parentElement?.style;
    if (
      parentStyle &&
      (parentStyle.visibility === "hidden" || parentStyle.opacity === "0")
    ) {
      return;
    }
    // The field is a mouse-hover effect: touch, pen, and held mouse buttons do nothing.
    if (event.pointerType !== "mouse" || event.buttons !== 0) return;

    pendingPointer = { x: event.clientX, y: event.clientY };
    requestFrame();
  }

  function rebuild() {
    if (destroyed) return;

    cancelFrame();
    pendingPointer = null;
    trail.length = 0;
    painter = null;
    previousDprQueryCleanup();

    width = layer.clientWidth;
    height = layer.clientHeight;
    resolved = resolveHoverFieldOptions(
      rawOptions,
      responsiveDefaultsForWidth(width)
    );
    layer.style.background = resolved.background;

    if (width <= 0 || height <= 0) {
      svg.style.display = "none";
      canvas.style.display = "none";
      syncPointerListener();
      return;
    }

    const pixelRatio = window.devicePixelRatio || 1;
    const grid = buildGridGeometry(width, height, resolved);
    const paths = buildGridPaths(height, grid, resolved, pixelRatio);

    svg.style.display = "block";
    svg.setAttribute("width", String(width));
    svg.setAttribute("height", String(height));
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

    linePath.setAttribute("d", paths.lines);
    linePath.style.stroke = resolved.lineColor;
    linePath.style.strokeWidth = String(resolved.lineWidth);
    markPath.setAttribute("d", paths.marks);
    markPath.style.stroke = resolved.markColor;
    markPath.style.strokeWidth = String(resolved.markWidth);

    const layout: DotLayout | null = buildDotLayout(
      width,
      height,
      grid,
      resolved
    );
    if (layout !== null) {
      const dots = resolved.dots;
      const scale = Math.min(pixelRatio, Math.max(0.5, dots.quality));

      canvas.style.display = "block";
      canvas.style.left = `${layout.canvasLeft}px`;
      canvas.style.top = `${layout.canvasTop}px`;
      canvas.style.width = `${layout.canvasWidth}px`;
      canvas.style.height = `${layout.canvasHeight}px`;
      canvas.width = Math.max(1, Math.round(layout.canvasWidth * scale));
      canvas.height = Math.max(1, Math.round(layout.canvasHeight * scale));

      const context = canvas.getContext("2d");
      if (context) {
        context.setTransform(scale, 0, 0, scale, 0, 0);
        context.clearRect(0, 0, layout.canvasWidth, layout.canvasHeight);

        const restColor: Rgba = resolveColor(
          probe,
          dots.restColor,
          "rgba(250, 54, 0, 0.32)"
        );
        const activeColor: Rgba = resolveColor(
          probe,
          dots.activeColor,
          "#fa3600"
        );

        painter = createDotPainter(
          canvas,
          layout,
          dots,
          restColor,
          activeColor
        );
        painter?.paintRest();
      }
    } else {
      canvas.style.display = "none";
    }

    syncPointerListener();
    watchDpr();
  }

  function onDprChange() {
    rebuild();
  }

  function previousDprQueryCleanup() {
    dprQuery?.removeEventListener("change", onDprChange);
    dprQuery = null;
  }

  function watchDpr() {
    previousDprQueryCleanup();
    dprQuery = window.matchMedia(
      `(resolution: ${window.devicePixelRatio || 1}dppx)`
    );
    dprQuery.addEventListener("change", onDprChange);
  }

  function onReducedMotionChange() {
    rebuild();
  }

  const resizeObserver = new ResizeObserver(() => {
    if (layer.clientWidth !== width || layer.clientHeight !== height) rebuild();
  });
  resizeObserver.observe(layer);

  const intersectionObserver = new IntersectionObserver((entries) => {
    visible = entries[0]?.isIntersecting ?? true;
    if (!visible) {
      pendingPointer = null;
    } else if (themeDirty) {
      themeDirty = false;
      updateThemeColors();
    }
  });
  intersectionObserver.observe(layer);

  function updateThemeColors() {
    if (destroyed) return;
    if (!visible) {
      themeDirty = true;
      return;
    }
    themeDirty = false;

    let restColor: Rgba | null = null;
    let activeColor: Rgba | null = null;
    if (painter !== null) {
      const dots = resolved.dots;
      restColor = resolveColor(probe, dots.restColor, "rgba(250, 54, 0, 0.32)");
      activeColor = resolveColor(probe, dots.activeColor, "#fa3600");
    }

    layer.style.background = resolved.background;
    linePath.style.stroke = resolved.lineColor;
    markPath.style.stroke = resolved.markColor;

    if (painter !== null && restColor !== null && activeColor !== null) {
      painter.updateColors(restColor, activeColor);
    }
  }

  // Re-resolve CSS tokens and repaint canvas dots in place when Shade changes.
  const themeObserver = new MutationObserver(() => {
    updateThemeColors();
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  reducedMotion.addEventListener("change", onReducedMotionChange);
  fineHover.addEventListener("change", onReducedMotionChange);

  // Defer initial layout read & canvas build into rAF so mount never forces a
  // synchronous reflow during React's commit phase.
  initialRebuildRafId = requestAnimationFrame(() => {
    initialRebuildRafId = 0;
    rebuild();
  });

  return {
    update(nextOptions) {
      if (destroyed) return;
      rawOptions = nextOptions;
      if (initialRebuildRafId !== 0) return;
      const next = resolveHoverFieldOptions(
        rawOptions,
        responsiveDefaultsForWidth(layer.clientWidth)
      );
      // Inline option objects are common in React; skip the rebuild when nothing changed.
      if (JSON.stringify(next) === JSON.stringify(resolved)) return;
      resolved = next;
      rebuild();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (initialRebuildRafId !== 0) {
        cancelAnimationFrame(initialRebuildRafId);
        initialRebuildRafId = 0;
      }
      cancelFrame();
      previousDprQueryCleanup();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      themeObserver.disconnect();
      syncPointerListener();
      reducedMotion.removeEventListener("change", onReducedMotionChange);
      fineHover.removeEventListener("change", onReducedMotionChange);
      const context = canvas.getContext("2d");
      if (context) {
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.clearRect(0, 0, canvas.width, canvas.height);
      }
      svg.remove();
      canvas.remove();
      probe.remove();
      painter = null;
      trail.length = 0;
    },
  };
}
