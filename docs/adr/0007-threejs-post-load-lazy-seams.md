# Post-Load Background Lazy Seams for Three.js Modules

- **Status**: accepted

Three.js (`three`, `EffectComposer`, `GLTFLoader`, `DRACOLoader`, `HDRLoader`) is used only below the Hero fold (`MeshSimulation` in `About`, `SphereShowcase` + `SphareShowcaseStage` below `Engineering`), yet static imports previously bundled ~418 KiB+ of WebGL code into the initial `/` chunk:

1. **Initial Bundle Isolation (`SphereShowcase/section.ts` + Dynamic Seams)**:
   - `app/page.tsx` imports `SphereShowcase` from `@/app/components/SphereShowcase/section` (root entry point omitting `createSphereEngine` and `SphareShowcaseCard`), keeping `three` out of both Turbopack dev and Next.js production initial `/` chunks.
   - `SphereShowcase.tsx` renders a lightweight `560svh` height-preserving shell (`CLS = 0`) and dynamically imports `SphereShowcaseRuntime.tsx`, while `SphereShowcaseRuntime.tsx` lazy-loads `SphareShowcaseStage` / `SphareShowcaseCard` via `React.lazy` + `<Suspense fallback={null}>`.
   - `MeshSimulation.tsx` dynamically imports `./meshEngine` instead of statically importing `three`.
2. **Intent & Proximity Warmup (`onElementProximityOrIntent`)**:
   - `MeshSimulation`, `SphereShowcase`, and below-fold `SplitText` initializers (`AboutMotion`, `EngineeringMotion`, `TextReveal`) share `onElementProximityOrIntent` (`app/lib/idle-preload.ts`), keeping `three` (`0 KiB`) and below-fold `SplitText` DOM splitting/forced reflows out of idle initial mobile page loads (`y = 0`), then firing immediately on first user scroll/navigation intent or proximity `IntersectionObserver` entry.
   - `HoverField` gates global `window.pointermove` listeners to interactive desktop widths (`>= 1024px` + fine pointer) so mobile touch viewports carry zero idle pointer listeners.
   - `HeroPortrait` defers background decoding of the inactive Shade variant via `scheduleBackgroundTask` after `isRevealing` so LCP image decode runs uncontested.
   - `TextReveal` (`textReveal.css`) uses self-hosted `MDNichromeTest-Dark.otf` (`assets/fonts/md-nichrome/`) loaded via `next/font/local` (`--font-title-reveal`, `display: "swap"`, `preload: false` in `app/fonts.ts`) with zero external CDN requests or font-display blocking.
