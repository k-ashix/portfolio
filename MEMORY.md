# Project Memory & Debugging Notes

## Architecture & Design Decisions

### Theme Module (`app/context/ThemeContext.tsx`, `app/globals.css`, `app/layout.tsx`)
- **Default Shade**: `"dark"` (`#000000` pure black background).
- **Light Shade Placeholder**: `#F5F5F0` off-white placeholder. Comments mark where the final light tone should be substituted.
- **Pre-paint FOUC Prevention & Persistence**: `ThemeScript` runs synchronously in `<head>` to read `localStorage` (`portfolio-theme`) and sync both `document.documentElement.dataset.theme` and `<meta name="color-scheme">` before first paint.
- **CSS Color Tokens**: `app/globals.css` uses `light-dark()` tokens keyed off `color-scheme` (`dark` on `:root`, `light` on `:root[data-theme="light"]`), and disables WebKit scrollbars (`::-webkit-scrollbar { display: none; }`).
- **Global Text Selection**: `app/globals.css` defines `--theme-selection-bg` (`light-dark(#c92a00, var(--color-loader-accent))`) and `--theme-selection-fg` (`light-dark(var(--color-light-tone), var(--color-black))`) applied via separate `::selection` and `::-moz-selection` rules for WCAG AA contrast across both Shades without altering component-level pointer/selection behavior.

### Hero Module (`app/components/Hero/`)
- **Server Shell + Internal Client Seams**: `Hero.tsx` renders the 3-layer masked `ASHISH KUMAR` display title, `public/ashix.png` portrait (`fetchPriority="high"`), and grain texture on the server, while delegating GSAP entrance motion (`HeroEntrance.tsx`) and theme switching (`ShadeSwitcher.tsx`) to internal client seams.
- **3-Layer Text Masking**:
  1. `z-index: 10`: Back `ASHISH KUMAR` layer with solid fill (`.hero-name` + `.hero-name-solid`).
  2. `z-index: 20`: Foreground portrait (`public/ashix.png`).
  3. `z-index: 30`: Front `ASHISH KUMAR` layer with `color: transparent` and `-webkit-text-stroke` only (`pointer-events: none`, `aria-hidden="true"`).
- **Texture Isolation**: Subtle SVG `feTurbulence` grain sits on `z-index: 0` (`pointer-events: none`) behind all text and portrait layers so neither text nor image receives texture.
- **Fill-Only Interactive States**: Shade buttons (`The Dark`, `The Light`) use fill colors only—zero borders, strokes, or focus rings; `:focus-visible` shifts background fill for keyboard navigation (see `docs/adr/0001-fill-only-focus-indicators.md`).
- **Motion**: Entrance animation uses `gsap` with `gsap.context()` cleanup and `prefers-reduced-motion: reduce` guard.

### Typography (`app/fonts.ts`)
- Local `Jost` font family loaded from `assets/fonts/jost/` (`400`–`900`, with `900` Black for the Hero display name) via `next/font/local` and exposed as `--font-jost`.

## Debugging Notes
- Git worktree started without `node_modules`; install dependencies before running `next lint` / `next build` / `next dev`.
- `next.config.ts` routes `*.css` through `@tailwindcss/turbopack`, which breaks CSS Module class scoping in `*.module.css` during `next dev`. Use Tailwind CSS utility classes in `Hero.tsx` paired with a plain `Hero.css` stylesheet (`import "@/app/components/Hero/Hero.css"`).

### MediaFrame & MediaSeam (`app/components/MediaFrame/`)
- **Folded Deep Module**: `MediaSeam` (`MediaSeam.tsx`, `mediaSeam.engine.ts`) lives inside `app/components/MediaFrame/lib/` and is exposed via `app/components/MediaFrame/index.ts`.
- **Opt-In Scope**: Activated via `seam` on `MediaFrame` in `Engineering` and `CoverSheet` ("Read More") only; `About`, `Footer`, `Hero`, and `SphereShowcase` remain untouched.
- **Theme & Scroll Adaptation**: Uses `0px` sharp corners, `light-dark(#C92A00, #FA3600)` / `light-dark(#8F4A27, #E5BFA8)` accent seam palette (matching `--color-loader-accent` / `--color-loader-tan`), tightened dolly-zoom (`scale: 1.06 -> 1`, `y: 3% -> 0%`, `travel: 0.9`, `rate: 0.55`), and auto-detects the nearest scrollable ancestor (`CoverSheet` `scrollRef`) for `IntersectionObserver` without modifying `CoverSheet`.

- **Navbar Transparent Backdrop Blur ([ADR-0005](docs/adr/0005-navbar-transparent-backdrop-blur.md))**: Switched `.navbar-frame` to `transparent` with `backdrop-filter: blur(12px) saturate(140%)` isolated on `.navbar-frame::before`, added `data-scrolled={hasScrolledPastHero}` to boost `--navbar-text` to `--theme-fg` on scroll, and matched `.navbar-dropdown-panel` / `.navbar-mobile-drawer` to the same `transparent` + `blur(12px) saturate(140%)` + `PaperTexture` surface with `--theme-fg` subitem text.
