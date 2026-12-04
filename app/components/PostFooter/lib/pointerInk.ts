import gsap from "gsap";
import {
  POST_FOOTER_STAGE_HEIGHT,
  POST_FOOTER_STAGE_WIDTH,
} from "./ashixWordmark";

export interface PointerInkOptions {
  container: HTMLElement;
  svg: SVGSVGElement;
  pulseLayer: SVGGElement;
  coreCircle: SVGCircleElement;
  coreLobeCircle: SVGCircleElement;
  pulseCircle: SVGCircleElement;
  displacementMap?: SVGFEDisplacementMapElement | null;
}

interface Point2D {
  x: number;
  y: number;
}

// Compact (~1 letter wide) radius paired with strong displacement (scale ~58)
// and an offset lobe so the splash stays irregular like ink, never a circle.
const CORE_RADIUS = 60;
const LOBE_RADIUS = 40;
const LOBE_OFFSET_X = 22;
const LOBE_OFFSET_Y = -12;
const PULSE_RADIUS = CORE_RADIUS * 1.15;
export const INK_DISPLACEMENT_SCALE = 58;

/** Module-level SVG transform sync so rAF callbacks never depend on `this` method lookup. */
function syncCirclePositions(
  coreCircle: SVGCircleElement,
  coreLobeCircle: SVGCircleElement,
  pulseCircle: SVGCircleElement,
  corePos: Point2D,
  lobePos: Point2D,
  pulsePos: Point2D
): void {
  coreCircle.setAttribute("transform", `translate(${corePos.x} ${corePos.y})`);
  coreLobeCircle.setAttribute(
    "transform",
    `translate(${lobePos.x} ${lobePos.y})`
  );
  pulseCircle.setAttribute(
    "transform",
    `translate(${pulsePos.x} ${pulsePos.y})`
  );
}

/**
 * Pointer-driven monochrome organic ink-blob controller for the PostFooter wordmark.
 */
export class PointerInkController {
  private readonly container: HTMLElement;
  private readonly svg: SVGSVGElement;
  private readonly pulseLayer: SVGGElement;
  private readonly coreCircle: SVGCircleElement;
  private readonly coreLobeCircle: SVGCircleElement;
  private readonly pulseCircle: SVGCircleElement;

  private target: Point2D = {
    x: POST_FOOTER_STAGE_WIDTH / 2,
    y: POST_FOOTER_STAGE_HEIGHT / 2,
  };
  private corePos: Point2D = {
    x: POST_FOOTER_STAGE_WIDTH / 2,
    y: POST_FOOTER_STAGE_HEIGHT / 2,
  };
  private lobePos: Point2D = {
    x: POST_FOOTER_STAGE_WIDTH / 2,
    y: POST_FOOTER_STAGE_HEIGHT / 2,
  };
  private pulsePos: Point2D = {
    x: POST_FOOTER_STAGE_WIDTH / 2,
    y: POST_FOOTER_STAGE_HEIGHT / 2,
  };
  private rafId: number | null = null;
  private active = false;
  private stageActive = true;
  private disposed = false;

  constructor(options: PointerInkOptions) {
    this.container = options.container;
    this.svg = options.svg;
    this.pulseLayer = options.pulseLayer;
    this.coreCircle = options.coreCircle;
    this.coreLobeCircle = options.coreLobeCircle;
    this.pulseCircle = options.pulseCircle;

    this.svg.style.pointerEvents = "none";
    this.coreCircle.setAttribute("r", "0");
    this.coreLobeCircle.setAttribute("r", "0");
    this.pulseCircle.setAttribute("r", "0");
    this.pulseLayer.style.opacity = "0";
    syncCirclePositions(
      this.coreCircle,
      this.coreLobeCircle,
      this.pulseCircle,
      this.corePos,
      this.lobePos,
      this.pulsePos
    );

    options.displacementMap?.setAttribute(
      "scale",
      String(INK_DISPLACEMENT_SCALE)
    );
  }

  setStageActive(isActive: boolean): void {
    this.stageActive = isActive;
    if (!isActive) {
      this.fadeOut();
    }
  }

  static supportsFineHover(): boolean {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(any-hover: hover) and (any-pointer: fine)").matches;
  }

  private isReducedMotion(): boolean {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  private mapPointer(e: PointerEvent): void {
    const rect = this.svg.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
    this.target.x = nx * POST_FOOTER_STAGE_WIDTH;
    this.target.y = ny * POST_FOOTER_STAGE_HEIGHT;
  }

  private activateAt(e: PointerEvent): void {
    this.mapPointer(e);
    this.corePos = { ...this.target };
    this.lobePos = {
      x: this.target.x + LOBE_OFFSET_X,
      y: this.target.y + LOBE_OFFSET_Y,
    };
    this.pulsePos = { ...this.target };
    this.active = true;

    const dur = this.isReducedMotion() ? 0 : 0.52;

    gsap.to(this.coreCircle, {
      attr: { r: CORE_RADIUS },
      duration: dur,
      ease: "power3.out",
      overwrite: true,
    });
    gsap.to(this.coreLobeCircle, {
      attr: { r: LOBE_RADIUS },
      duration: dur ? dur * 1.15 : 0,
      ease: "power3.out",
      overwrite: true,
    });
    gsap.to(this.pulseCircle, {
      attr: { r: PULSE_RADIUS },
      duration: dur ? dur * 0.9 : 0,
      ease: "power3.out",
      overwrite: true,
    });
    gsap.to(this.pulseLayer, {
      opacity: 0.2,
      duration: dur ? dur * 0.9 : 0,
      ease: "power3.out",
      overwrite: true,
    });
    if (this.isReducedMotion()) {
      syncCirclePositions(
        this.coreCircle,
        this.coreLobeCircle,
        this.pulseCircle,
        this.corePos,
        this.lobePos,
        this.pulsePos
      );
      return;
    }
    this.startLoop();
  }

  private onPointerEnter = (e: PointerEvent): void => {
    if (!this.stageActive) return;
    this.activateAt(e);
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.stageActive) return;
    if (!this.active) {
      this.activateAt(e);
      return;
    }
    this.mapPointer(e);
    if (this.isReducedMotion()) {
      this.corePos = { ...this.target };
      this.lobePos = {
        x: this.target.x + LOBE_OFFSET_X,
        y: this.target.y + LOBE_OFFSET_Y,
      };
      this.pulsePos = { ...this.target };
      syncCirclePositions(
        this.coreCircle,
        this.coreLobeCircle,
        this.pulseCircle,
        this.corePos,
        this.lobePos,
        this.pulsePos
      );
    }
  };

  private onPointerLeave = (): void => {
    this.fadeOut();
  };

  /** Smoothly retracts active ink mask circles (used on leave or programmatic hide). */
  fadeOut(): void {
    if (this.disposed) return;
    this.active = false;
    const dur = this.isReducedMotion() ? 0 : 0.72;

    gsap.to(this.coreCircle, {
      attr: { r: 0 },
      duration: dur,
      ease: "power2.out",
      overwrite: true,
    });
    gsap.to(this.coreLobeCircle, {
      attr: { r: 0 },
      duration: dur ? dur * 0.9 : 0,
      ease: "power2.out",
      overwrite: true,
    });
    gsap.to(this.pulseCircle, {
      attr: { r: 0 },
      duration: dur ? dur * 1.15 : 0,
      ease: "power3.out",
      overwrite: true,
    });
    gsap.to(this.pulseLayer, {
      opacity: 0,
      duration: dur ? dur * 1.15 : 0,
      ease: "power3.out",
      overwrite: true,
    });
  }

  private startLoop(): void {
    if (this.rafId !== null || this.disposed) return;
    const tick = () => {
      if (this.disposed) {
        this.rafId = null;
        return;
      }

      this.corePos.x += (this.target.x - this.corePos.x) * 0.11;
      this.corePos.y += (this.target.y - this.corePos.y) * 0.11;

      const lobeTargetX = this.target.x + LOBE_OFFSET_X;
      const lobeTargetY = this.target.y + LOBE_OFFSET_Y;
      this.lobePos.x += (lobeTargetX - this.lobePos.x) * 0.16;
      this.lobePos.y += (lobeTargetY - this.lobePos.y) * 0.16;

      this.pulsePos.x += (this.target.x - this.pulsePos.x) * 0.08;
      this.pulsePos.y += (this.target.y - this.pulsePos.y) * 0.08;

      syncCirclePositions(
        this.coreCircle,
        this.coreLobeCircle,
        this.pulseCircle,
        this.corePos,
        this.lobePos,
        this.pulsePos
      );

      const coreR = parseFloat(this.coreCircle.getAttribute("r") ?? "0");
      const pulseR = parseFloat(this.pulseCircle.getAttribute("r") ?? "0");
      if (this.active || coreR > 0.25 || pulseR > 0.25) {
        this.rafId = requestAnimationFrame(tick);
      } else {
        this.rafId = null;
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  mount(): () => void {
    if (!PointerInkController.supportsFineHover()) {
      return () => {};
    }
    this.disposed = false;
    this.container.addEventListener("pointerenter", this.onPointerEnter);
    this.container.addEventListener("pointermove", this.onPointerMove);
    this.container.addEventListener("pointerleave", this.onPointerLeave);

    return () => {
      this.disposed = true;
      this.active = false;
      this.container.removeEventListener("pointerenter", this.onPointerEnter);
      this.container.removeEventListener("pointermove", this.onPointerMove);
      this.container.removeEventListener("pointerleave", this.onPointerLeave);
      gsap.killTweensOf([
        this.pulseLayer,
        this.coreCircle,
        this.coreLobeCircle,
        this.pulseCircle,
      ]);
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    };
  }
}
