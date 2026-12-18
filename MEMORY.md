# Project Memory & Debugging Notes

## Architecture & Design Decisions

### Theme Module (`app/context/ThemeContext.tsx`, `app/globals.css`, `app/layout.tsx`)
- **Default Shade**: `"dark"` (`#000000` pure black background).
- **Light Shade Placeholder**: `#F5F5F0` off-white placeholder (`--color-light-tone: #f5f5f0` in `app/globals.css`, shared with `MobileNav` and `Footer`). Comments mark where the final light tone should be substituted.
- **Pre-paint FOUC Prevention & Persistence**: `ThemeScript` runs synchronously in `<head>` to read `localStorage` (`portfolio-theme`) and sync both `document.documentElement.dataset.theme` and `<meta name="color-scheme">` before first paint.
- **CSS Color Tokens**: `app/globals.css` uses `light-dark()` tokens keyed off `color-scheme` (`dark` on `:root`, `light` on `:root[data-theme="light"]`), disables WebKit scrollbars (`::-webkit-scrollbar { display: none; }`), and coordinates a unified `0.85s` `var(--ease-calm)` transition (`--theme-transition-duration` gated by `data-theme-switching="true"` on `<html>`) across backgrounds, typography, borders, and `.paper-texture` opacity (skipped under `prefers-reduced-motion: reduce`), without `startViewTransition` root bitmap snapshots.
- **Flicker-Free Theme-Reactive Components & WCAG AA Contrast**: `--theme-reveal-rest` (`light-dark(#9e3814, #c94e1c)`) and `--theme-reveal-heat` (`light-dark(#c92a00, var(--color-loader-accent))`) satisfy WCAG AA contrast in both modes, while `AboutMotion`, `EngineeringMotion` (sharing `app/lib/split-wave.ts`), and `TextReveal` animate CSS `--r-h` / `--r-s` `color-mix()` variables (`.reveal-color-unit` / `.text-reveal-unit`) so `SplitText` DOM nodes never tear down/rebuild on Shade switches; `HeroPortrait` pre-decodes both portrait variants on mount and aligns its `0.95s` GSAP mask wash; `HoverField` repaints dot colors in place via `painter.updateColors()` without clearing/resizing the `<canvas>` and skips occluded/offscreen work; `MeshSimulation` smoothly lerps shader color uniforms and pauses its signal-cycle interval when offscreen; `--theme-btn-focus-bg` / `--theme-btn-active-focus-bg` meet `>= 3:1` fill-only `:focus-visible` contrast; pending footer link uses `text-white/60` (`>= 4.5:1`), and `.burger` / `.the-footer__top` omit borders per the fill-only UI rule.
- **Global Text Selection**: `app/globals.css` defines `--theme-selection-bg` (`light-dark(#c92a00, var(--color-loader-accent))`) and `--theme-selection-fg` (`light-dark(var(--color-light-tone), var(--color-black))`) applied via separate `::selection` and `::-moz-selection` rules for WCAG AA contrast across both Shades without altering component-level pointer/selection behavior.

### Hero Module (`app/components/Hero/`)
- **Server Shell + Internal Client Seams**: `Hero.tsx` renders the 3-layer masked `ASHISH KUMAR` display title, `/ashix.dark.webp` & `/ashix.light.webp` portraits (with `fetchPriority="high"` / `loading="eager"` on the active Shade portrait only), and grain texture on the server, while delegating GSAP entrance motion (`HeroEntrance.tsx`) and theme switching (`ShadeSwitcher.tsx`) to internal client seams.
- **3-Layer Text Masking**:
  1. `z-index: 10`: Back `ASHISH KUMAR` layer with solid fill (`.hero-name` + `.hero-name-solid`).
  2. `z-index: 20`: Foreground portrait (`/ashix.dark.webp` & `/ashix.light.webp` via `HeroPortrait`).
  3. `z-index: 30`: Front `ASHISH KUMAR` layer with `color: transparent` and `-webkit-text-stroke` only (`pointer-events: none`, `aria-hidden="true"`).
- **Texture Isolation**: Subtle SVG `feTurbulence` grain sits on `z-index: 0` (`pointer-events: none`) behind all text and portrait layers so neither text nor image receives texture.
- **Fill-Only Interactive States**: Shade buttons (`The Dark`, `The Light`) use fill colors only—zero borders, strokes, or focus rings; `:focus-visible` shifts background fill for keyboard navigation (see `docs/adr/0001-fill-only-focus-indicators.md`).
- **Motion**: Entrance animation uses `gsap` with `gsap.context()` cleanup and `prefers-reduced-motion: reduce` guard.

### Typography (`app/fonts.ts`)
- Local `Jost` font family loaded from `assets/fonts/jost/` (`400`–`900`, with `900` Black for the Hero display name) via `next/font/local` and exposed as `--font-jost`.

## Debugging Notes
- Git worktree started without `node_modules`; install dependencies before running `next lint` / `next build` / `next dev`.
- `next.config.ts` routes `*.css` through `@tailwindcss/turbopack`, which breaks CSS Module class scoping in `*.module.css` during `next dev`. Use Tailwind CSS utility classes in `Hero.tsx` paired with a plain `Hero.css` stylesheet (`import "./Hero.css"` inside `app/components/Hero/lib/Hero.tsx`).

### MediaFrame & MediaSeam (`app/components/MediaFrame/`)
- **Folded Deep Module**: `MediaSeam` (`MediaSeam.tsx`, `mediaSeam.engine.ts`) lives inside `app/components/MediaFrame/lib/` and is exposed via `app/components/MediaFrame/index.ts`.
- **Opt-In Scope**: Activated via `seam` on `MediaFrame` in `Engineering` and `CoverSheet` ("Read More") only; `About`, `Footer`, `Hero`, and `SphereShowcase` remain untouched.
- **Theme & Scroll Adaptation**: Uses `0px` sharp corners, `light-dark(#C92A00, #FA3600)` / `light-dark(#8F4A27, #E5BFA8)` accent seam palette (matching `--color-loader-accent` / `--color-loader-tan`), tightened dolly-zoom (`scale: 1.06 -> 1`, `y: 3% -> 0%`, `travel: 0.9`, `rate: 0.55`), and auto-detects the nearest scrollable ancestor (`CoverSheet` `scrollRef`) for `IntersectionObserver` without modifying `CoverSheet`.

- **Navbar Transparent Backdrop Blur ([ADR-0005](docs/adr/0005-navbar-transparent-backdrop-blur.md))**: Switched `.navbar-frame` to `transparent` with `backdrop-filter: blur(12px) saturate(140%)` isolated on `.navbar-frame::before`, added `data-scrolled={hasScrolledPastHero}` to boost `--navbar-text` to `--theme-fg` on scroll, and matched `.navbar-dropdown-panel` / `.navbar-mobile-drawer` to the same `transparent` + `blur(12px) saturate(140%)` + `PaperTexture` surface with `--theme-fg` subitem text.

### SphereShowcase & SphareShowcaseCard (`app/components/SphereShowcase/`)
- **Integrated Card Story Mode**: Ported `SphareShowcaseCard`, `SphareShowcaseStage`, `ribbon-stage-engine.ts`, `ribbon-math.ts`, and `ribbon-shaders.ts` into `app/components/SphereShowcase/lib/` and exported them from `app/components/SphereShowcase/index.ts`.
- **3D Raycasting & `originRect`**: `sphere-engine.ts` raycasts pointer hover/click on the 80 Fibonacci sphere panels, projects the clicked panel's 4 corners into a viewport `originRect`, pauses sphere rotation (`setPaused(true)`) while open, and resumes after the closing ribbon wave completes.
- **Future-Ready Story Skeleton**: `SphereSlideItem` and `SSOT_SLIDES` include optional `eyebrow`, `title`, `subtitle`, `description`, `storyParagraphs`, and `storyImages` slots rendered inside `SphareShowcaseCard`'s staggered story column.
- **Locked Mobile & Tablet Choreography ([ADR-0006](docs/adr/0006-sphere-card-mobile-tablet-choreography.md))**: Mobile (`< 768px`) and tablet (`768px–1023px`) card reveal/close timings (`mobileBreakpoint: 1024`, tablet `quinticStep` Stage 1 launch at `1560ms`, `TEXT_TUCK_MS = 680`, and `50ms` reverse-stagger `blur-[6px]` exit) are verified and guarded—do not alter without explicit user confirmation.
- **Deferred Card Stage & Clean WebGL Lifecycle**: `<SphareShowcaseStage>` mounts only while `activePanel !== null` (eliminating initial-load WebGL2 probe + `warmupMaterial` compile/dispose warnings and duplicate 60-texture preloads), and `MeshSimulation` defers its rAF loop until `IntersectionObserver` confirms visibility.

### SEO & AIO (`app/lib/site-seo.ts`, `app/layout.tsx`, `app/page.tsx`, `app/robots.ts`, `app/sitemap.ts`, `app/llms.txt/route.ts`)
- Expanded minimal `ASHISH` site metadata, JSON-LD `@graph` (`WebSite`, `ProfilePage`, `Person`, `SoftwareSourceCode` for `Edu Babu` and `Windhawk Mods`), `/robots.txt`, `/sitemap.xml`, and `/llms.txt` using `NEXT_PUBLIC_SITE_URL` when set (with explicit `TODO`s for production domain, favicon, and `opengraph-image`).

### CoverSheetRail, LiquidText Bold & Desktop Story Layout (`app/components/CoverSheet/`, `app/components/LiquidText/`, `app/components/Engineering/lib/stories/`)
- **Reusable Chapter Rail (`CoverSheetRail`)**: Added `navLabel?: string` on `CoverSheetSection` and automatic desktop (`lg:`+) right-margin dot progress/jump rail (`CoverSheetRail.tsx`) with translucent expanded backdrop scrim, WCAG AA Light Shade active contrast (`#b02500`), GPU-only `clip-path`/`transform`/`filter` staggered reveal on pointer proximity/focus, WCAG 2.5.3 matching labels, fill-only `:focus-visible`, and `Lenis`-synced smooth jump scrolling; `CoverSheet` also marks background `document.body` siblings `inert` while open, restores trigger focus on close, and exposes a mobile (`lg:hidden`) Shade toggle beside `Close`.
- **LiquidText Inline Bold & Bold-Italic**: Extended `parse-text.ts`, `LiquidText.tsx`, and `liquid-text.css` to support `**bold**` (preserving nested `*italic*`) and `***bold-italic***` with exact `spaceAfter` whitespace preservation (avoiding spurious spaces in `Auto-***offload***`), memoized parsing, and suppressed synthetic bold on `Instrument Serif` (400-only).
- **Viewport-Clamped `Tooltip`**: Deepened `Tooltip` (`app/components/Tooltip/`) to own viewport edge-clamping, `(hover: hover)`-gated hover/keyboard `:focus-visible`, `Escape` dismissal, and `touchToggle` tap-to-close state, eliminating duplicated listener/edge logic in `StoryLoadingCircle` (in-view-paused Motion loop, `>= 24×24px` target) and `StoryStackIcons`.
- **Unified Tablet & Desktop Editorial Layout**: Capped `STORY_CONTAINER_CLASS` at `1220px–1260px` with right-side clearance for `CoverSheetRail`, unified `StoryChapter`, `StoryTwoColumnChapter`, and `StoryMediaSplitChapter` on `StoryHeadingBlock` with tightened vertical rhythm and `STORY_LIQUID_RANGE = { start: 0.96, end: 0.72 }`, and activated `md:grid-cols-2` starting at `768px` tablet across Chapters 1–8.
