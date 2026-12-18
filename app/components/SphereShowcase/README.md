# SphereShowcase Deep Module

Scroll-driven 3D immersion section positioned between `Engineering` and `Footer`, presenting the VR headset → 3D Fibonacci slide sphere → statement reveal choreography.

## Layout & Boundary Rules

- **Entry points (public)**: `app/components/SphereShowcase/index.ts` and `app/components/SphereShowcase/sphere-showcase.css`
- **Private internals**: `app/components/SphereShowcase/lib/` (blocked from external imports by `.dependency-cruiser.cjs`)
- **Co-located tests**: `app/components/SphereShowcase/tests/` (imports only through the root entry point)
- **Runtime 3D & media assets**: `public/assets/sphere-showcase/` (`models/`, `hdr/`, `draco/`, `slides/`)

External callers must import strictly from `@/app/components/SphereShowcase`.

## Quick Usage (Next.js App Router)

```tsx
import { SphereShowcase } from "@/app/components/SphereShowcase";

export default function MyPage() {
  return (
    <SphereShowcase
      canvasMode="sticky"
      smoothScroll={false}
      slides={[
        { id: "slide-1", src: "/assets/sphere-showcase/slides/1.webp", alt: "Slide 1" },
        { id: "slide-2", src: "/assets/sphere-showcase/slides/2.webp", alt: "Slide 2" },
      ]}
    />
  );
}
```

### Typography

`SphereShowcase` inherits the portfolio's global typography tokens from `app/fonts.ts` (`--font-display` Jost, `--font-editorial` Instrument Serif italic, `--font-body` Inter). Pass `fonts` (`display`, `editorial`, `body`, `className`) to override them per instance.

## Public API

- `<SphereShowcase {...props} />`: Scroll-driven `ImmersionTrack` (`480svh` default) with demand-driven WebGL rendering, smooth fan coast-down on exit/reduced-motion, deferred offscreen boot & slide loading, and `next/link` for internal routes.
- `createSphereEngine(canvas, config, callbacks)`: Imperative Three.js engine handle exposing `setProgress`, `setReducedMotion`, `updateSlides`, `updateConfig`, `resize`, and `destroy`.
- `SPHERE_DEFAULT_CONFIG` & `SSOT_SLIDES`: Default asset manifest, copy, palette, and keyframe configuration.

## Verification

```bash
npm run check
node --test app/components/SphereShowcase/tests/sphere-showcase.test.mjs
```
