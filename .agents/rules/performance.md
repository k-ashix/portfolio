# Performance & Lighthouse Rules

Consult **before** optimizing load speed, fonts, WebGL, textures, CLS, TBT, or running Lighthouse.

## Visual Preservation & Ask-First Contract

- **Zero unauthorized cuts**: Preserve all animations, scroll choreography, fonts, weights, story sections, textures, and design tokens. Performance gains come from delivery ordering, scheduling, chunking, and layout stability—not cutting features.
- **Ask first with a 2–3 line impact summary**: Before modifying anything that affects visuals, animations, layout, fonts, textures, or interactive behavior, name _where_ it appears, _what_ changes visually/functionally, and _why_ it matters, then wait for explicit confirmation.
- **Paper grain (`public/paper-grain.png`)**: Keep the `128×128` seamless PNG (`6,201 B`, `background-size: 192px 192px`, `contain: strict`) scoped to `:root[data-theme="light"]` with `background-image: none` in Dark Shade. Avoid runtime SVG `<feTurbulence>` filters.

## Critical Path, Fonts & Routing

- **Single font preload**: Keep `preload: true` exclusively on `jostHero` (`Jost-900-Black.woff2`). Scope deferred Google/local font tokens via `DeferredFonts.tsx` and synchronous `<head>` `DEFERRED_FONT_HEAD_SCRIPT` (`app/layout.tsx`) so `#hash` arrivals avoid swap CLS. Never auto-trigger deferred below-fold fonts via short timers (`< 5s`) that fire inside Slow 4G mobile Lighthouse traces. Keep `adjustFontFallback` enabled.
- **External cacheable CSS & isolated 404**: Keep `experimental.inlineCss: false` in `next.config.ts` (Next.js `16.4.6` with `cacheComponents` duplicated inlined CSS 3× in initial HTML: `475.5 KiB` raw / `86.5 KiB` gzip vs `88.7 KiB` raw / `17.5 KiB` gzip HTML with external CSS). Re-test `inlineCss: true` only after Next.js upgrades. Keep `app/not-found.tsx` behind client boundary `app/_not-found-client.tsx` (`dynamic(..., { ssr: false })`) so `NotFound.css` never leaks onto `/`.
- **Single LCP priority**: Apply `preload` + `fetchPriority="high"` solely to each route's single above-the-fold LCP `<Image>`, and `loading="lazy"` on below-fold images and stack icons. Use `≤ 5 KiB` lossless `.webp` for monochrome luminance-mask icons.

## Scheduling, Proximity & Layout Stability

- **Strict proximity**: Gate heavy below-fold initializers behind `onElementProximityOrIntent(el, rootMargin, init, { mode: "proximity" })` (`app/lib/idle-preload.ts`). Bind scroll intent to `touchmove` rather than `touchstart`.
- **No `content-visibility: auto` on multi-viewport sections**: Never apply `content-visibility: auto` to sticky, `ScrollTrigger`, WebGL, or multi-viewport sections.
- **Stable SSR shells & reservations**: Keep outer section landmarks/headlines mounted in SSR across lazy runtime hydration (`createPortal` overlays). Reserve explicit `min-h` / `height` on async copy and mobile font-swap lines (`Footer`, `LocalTimeStatus`, `GitHubContributions`).
- **Single responsive DOM tree**: Render one SSR tree across breakpoints (`EngineeringStage` defaults to `"grid"`, styled responsively via CSS on `< 768px`) to avoid hydration remounts.
- **Read-before-write & cold-start observers**: Defer initial `scrollY` / `getBoundingClientRect` checks to `requestAnimationFrame` or `IntersectionObserver`; batch DOM reads before style writes; initialize `IntersectionObserver`-backed scroll tasks as `visible: false`.

## Motion, Overlays & WebGL

- **Right runtime per trigger**: Use CSS transitions/`@keyframes` for UI micro-states, WAAPI for one-shot entrances/SVG strokes, lazy `GSAP` + `Lenis` for scroll-scrubbed timelines (skip GSAP on routes without `ScrollTrigger`), and deferred `motion/react` (`LazyMotion strict` via `PageLoader`'s async `loadDomAnimation()`) strictly for overlays.
- **No permanent full-viewport `will-change`**: Promote animated layers sparingly (`backface-visibility: hidden` on `SheetStack` content) and merge slot content + scrim into one `gsap.timeline` per slot. Gate `ScrollTrigger.refresh()` to `rAF` on actual `viewMode` toggles.
- **Macrotask-chunked WebGL & queued scroll lock**: Split Three.js stage creation and GLB/HDR loaders across `setTimeout(..., 0)` macrotasks, chunk multi-texture prewarms in `scheduleBackgroundTask`, pause `rAF` loops offscreen/hidden, and queue `SmoothScroll.stop()` state before lazy `Lenis` creation.

## Lighthouse Verification Gate

- Run `node scripts/lighthouse-baseline.mjs --runs 3` against a **clean production build** on port `3001` (per [build-and-servers.md](./build-and-servers.md)) across `/`, `/about`, `/work`, `/showcase`, `/contact`, and `/work/<slug>` on Desktop and Mobile.
- Target **100/100/100/100** and Good Core Web Vitals (`LCP ≤ 2.5s`, `INP ≤ 200ms`, `CLS ≤ 0.1`). Record `environment.benchmarkIndex` alongside every run so host CPU dips are never mistaken for code regressions.
- **Never fake, cherry-pick, or hide metrics**: Report raw individual run ranges (min/median/max) whenever any run scores `< 100` or `n/a`, keep `.lighthouse/performance-score.md` strictly append-only (never delete or overwrite earlier passes), explicitly disclose untested routes and redirect warnings, and never claim "all routes 100/100" unless every tested run genuinely achieved `100`.
- Keep `scripts/lighthouse-baseline.mjs` tracked in git and `/.lighthouse/` ignored in `.gitignore`. Re-verify in live Dark/Light Shades and `prefers-reduced-motion: reduce`. Running `node scripts/lighthouse-baseline.mjs` on port `3001` is pre-approved.

## Performance Skill Routing

Load **only** the skills whose domain matches the active task—never load all blindly. All skills below are pre-approved:

| When                                                                          | Skill(s)                    |
| :---------------------------------------------------------------------------- | :-------------------------- |
| Load speed, bundles, TBT, WebGL, re-renders, or Lighthouse regression hunting | `/performance-optimization` |
| Slow Largest Contentful Paint (LCP) or Core Web Vitals diagnosis              | `/debug-optimize-lcp`       |
| Layout shift (CLS), jumping controls, or font/image reservation fixes         | `/fix-layout-shift`         |
| Frame drops, jank, composite-only properties, or GPU layer budget             | `/animation-performance`    |
| Auditing motion across routes for optimization plans (read-only)              | `/improve-animations`       |
| Browser-level Lighthouse / DevTools trace checks                              | `/chrome-devtools`          |
| Browser extension work (only if applicable)                                   | `/chrome-extensions`        |
| Unsure which skill, workflow, or polish trade-off fits best                   | `/ask-matt`, `/ask-emil`    |
