import gsap from "gsap";

export interface SplitColorWaveOptions {
  trigger: HTMLElement;
  targets: HTMLElement[];
  start: string;
  end: string;
  scrub: boolean | number;
  stagger: number;
  heatDuration: number;
  settleDuration: number;
  invalidateOnRefresh?: boolean;
  force3D?: boolean;
}

/**
 * Build a scroll-scrubbed heat-to-ink color wave over SplitText units using
 * CSS custom properties (`--r-h`, `--r-s`) so theme switches never rebuild DOM.
 */
export function buildSplitColorWave({
  trigger,
  targets,
  start,
  end,
  scrub,
  stagger,
  heatDuration,
  settleDuration,
  invalidateOnRefresh = false,
  force3D = false,
}: SplitColorWaveOptions): gsap.core.Timeline {
  gsap.set(targets, {
    "--r-h": "0%",
    "--r-s": "0%",
    ...(force3D ? { force3D: true } : {}),
  });

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger,
      start,
      end,
      scrub,
      ...(invalidateOnRefresh ? { invalidateOnRefresh: true } : {}),
    },
  });

  targets.forEach((targetEl, idx) => {
    const startAt = idx * stagger;
    tl.to(
      targetEl,
      {
        "--r-h": "100%",
        duration: heatDuration,
        ease: "sine.out",
      },
      startAt
    ).to(
      targetEl,
      {
        "--r-s": "100%",
        duration: settleDuration,
        ease: "sine.inOut",
      },
      startAt + heatDuration
    );
  });

  return tl;
}
