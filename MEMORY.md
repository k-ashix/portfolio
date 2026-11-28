# Project Memory & Debugging Notes

## Architecture & Design Decisions

### Theme Context (`app/context/ThemeContext.tsx`)
- **Default Shade**: `"dark"` (`#000000` pure black background).
- **Light Shade Placeholder**: `#F5F5F0` off-white placeholder. Comments mark where the final light tone should be substituted.
- **Persistence**: Stored in `localStorage` under `portfolio-theme` and mirrored to `document.documentElement.dataset.theme` (`"dark"` | `"light"`).
- **SSR Safety**: `<html>` initializes with `data-theme="dark"` so first paint has zero theme flash.

### Hero Module (`app/components/Hero/`)
- **3-Layer Text Masking**:
  1. `z-index: 1`: Back `ASHISH KUMAR` layer with solid fill.
  2. `z-index: 2`: Foreground portrait (`public/ashix.png`).
  3. `z-index: 3`: Front `ASHISH KUMAR` layer with `color: transparent` and `-webkit-text-stroke` only (`pointer-events: none`, `aria-hidden="true"`).
- **Texture Isolation**: Subtle SVG `feTurbulence` grain sits on `z-index: 0` (`pointer-events: none`) behind all text and portrait layers so neither text nor image receives texture.
- **No Invented Strokes/Outlines**: Shade buttons (`The Dark`, `The Light`) use fill colors only—zero borders, strokes, or focus rings.
- **Motion**: Entrance animation uses `gsap` with `gsap.context()` cleanup and `prefers-reduced-motion: reduce` guard.

### Typography (`app/fonts.ts`)
- Local `Jost` font family loaded from `assets/fonts/jost/` (`400`–`900`, with `900` Black for the Hero display name) via `next/font/local` and exposed as `--font-jost`.

## Debugging Notes
- Git worktree started without `node_modules`; install dependencies before running `next lint` / `next build` / `next dev`.
- `next.config.ts` routes `*.css` through `@tailwindcss/turbopack`, which breaks CSS Module class scoping in `*.module.css` during `next dev`. Use Tailwind CSS utility classes in `Hero.tsx` paired with a plain `Hero.css` stylesheet (`import "@/app/components/Hero/Hero.css"`).
