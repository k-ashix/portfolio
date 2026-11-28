# Repository Engineering Standards & Architecture Rules

https://nextjs.org/ - Always prefer for files structure and their names
Use - Absolute Path Only (eg. @example/example/example - similar to this)
This repository contains reusable, high-fidelity architectural user interface components built with Next.js (App Router), React 19, TypeScript, and Tailwind CSS. All contributors and automated agents must adhere strictly to these rules.

"version": "V.YY.MMDD" = Version number of app

- V -> Version - Always Ask Before Updating (eg. 1)
- YY -> Current Year - Always Follow Current Time (eg. 2026 as 26 )
- MM -> Current Months - Always Follow Current Time (eg. 12 )
- DD -> Current Date - Always Follow Current Time (eg. 23 )

---

## 1. Professional Conduct & Communication Tone

- **Tone**: Professional, clear, and direct, reflecting senior software engineering standards.
- **Jargon Ban**: Avoid artificial labeling, temporary milestones, or informal markers (e.g., `v1`, `v2`, `phase 1`, `bug 2`, `WIP`, `hack`, `quick fix`, or `migration note`).
- **Code Clarity**: Self-documenting code with precise domain naming takes precedence over comment narratives.

---

## 2. Deep Module Boundaries & Public API Policy

Every component directory within `components/` operates as a deep module:

- **Barrel Barriers**: Each feature directory **must** have an `index.ts` file that acts as its sole public barrier.
- **Import Rules**: External consumers must import from `@/components/<feature>` (e.g., `@/components/cursor`), never from internal files like `@/components/cursor/crosshair-cursor`.
- **Public API Documentation**: Any modification to exported types, components, props, or event signatures must be updated simultaneously in `PUBLIC_APIS.md` and logged in `MEMORY.md`. Never alter a public interface blindly without updating documentation.

---

## 3. React 19 & Next.js Standards

- **Server/Client Boundary**: Every component utilizing browser APIs (`window`, `document`, `requestAnimationFrame`, `ResizeObserver`, `gsap`) must explicitly declare `'use client'` at the top of the file.
- **Ref Access Rules (`react-hooks/refs`)**: Never read or write `ref.current` during the render phase. All ref mutations and imperative operations must be contained within `useEffect`, callbacks, or event listeners.
- **Lifecycle Cleanup & Memory Leak Prevention**: Every subscription, event listener, `ResizeObserver`, GSAP tween, or `requestAnimationFrame` loop must be torn down and canceled in the effect's cleanup return function.
- **Dependency Arrays**: All hooks (`useEffect`, `useCallback`, `useMemo`) must declare complete dependency arrays without suppressing ESLint exhaustive-deps rules.

---

## 4. Modern Web, CSS & Design Systems

- **CSS Tokens**: Centralize design tokens using semantic CSS custom properties (`--fb-*`, `--cursor-*`, `--art-*`) scoped under `:root` or component containers.
- **Viewport & Overflow Rules**:
  - Apply `overflow-x: clip;` on root layout containers (`html`, `body`).
  - Never use `overflow: hidden;` on the page body to mask horizontal layout blowouts.
  - Never use `100vw` for full-width containers; prefer `100%` with fluid gutters using `clamp()`.
- **Hardware Acceleration**: Use GPU-accelerated transforms (`translate3d`, `scale`) with `will-change` hints for high-frequency interactive elements (e.g., crosshairs, selection boxes) to prevent layout thrashing.
- **Accessibility (a11y)**:
  - Always provide `@media (prefers-reduced-motion: reduce)` fallbacks that preserve essential content and status while disabling high-frequency animations.
  - Ensure interactive stages feature semantic roles (`role="region"`, `role="application"`) and descriptive `aria-label` attributes.
- **No Invented Strokes, Outlines, or Focus Rings**:
  - Never invent unrequested outlines, strokes, borders, or focus rings (e.g., `outline`, `border`, `box-shadow` rings) on buttons, cards, or interactive elements.
  - Apply strokes only when explicitly specified by the design (such as the front stroke-only text layer in the Hero 3-layer stack).
- **Color Token Discipline**:
  - `#000000` is the sole pure black token.
  - White/light surfaces currently use an off-white placeholder (`#F5F5F0`) with explicit comments marking it as a placeholder tone to be finalized later.
- **Texture Separation**:
  - Background layers may carry subtle texture; typography and foreground portrait/media assets must remain completely free of texture.
- **Motion Libraries Only**:
  - Use established motion libraries (`gsap`) for animations and transitions. Never write custom hand-rolled CSS keyframe loops or custom `requestAnimationFrame` animation engines.
- **Typography**:
  - Use the local `Jost` font family (`assets/fonts/jost/`), with weight `900` (`Jost-900-Black.ttf`) for Hero display typography.
- **No Invented Strokes, Outlines, or Focus Rings**:
  - Never invent unrequested outlines, strokes, borders, or focus rings (e.g., `outline`, `border`, `box-shadow` rings) on buttons, cards, or interactive elements.
  - Apply strokes only when explicitly specified by the design (such as the front stroke-only text layer in the Hero 3-layer stack).
- **Color Token Discipline**:
  - `#000000` is the sole pure black token.
  - White/light surfaces currently use an off-white placeholder (`#F5F5F0`) with explicit comments marking it as a placeholder tone to be finalized later.
- **Texture Separation**:
  - Background layers may carry subtle texture; typography and foreground portrait/media assets must remain completely free of texture.
- **Motion Libraries Only**:
  - Use established motion libraries (`gsap`) for animations and transitions. Never write custom hand-rolled CSS keyframe loops or custom `requestAnimationFrame` animation engines.
- **Typography**:
  - Use the local `Jost` font family (`assets/fonts/jost/`), with weight `900` (`Jost-900-Black.ttf`) for Hero display typography.
- G:\8_VS\Portfolio\app\components\TextReveal - only use this moudle when - explecatly - told- 
- webkit scrollbars - always dissabled
---

## 5. Comment Formatting Guidelines

- **Allowed Formats**:
  - Single-line centered section markers:
    - TypeScript / JavaScript: `// --- SECTION LABEL ---` and `// --- SECTION LABEL (END) ---`
    - CSS: `/* --- SECTION LABEL --- */` and `/* --- SECTION LABEL (END) --- */`
  - Balanced dashes per side (3 to 10 dashes), keeping overall line length compact (~50–65 characters).
  - Concise inline comments explaining non-obvious logic (e.g., `// SVG matrix transform inverse maps client coordinates`).
- **Banned Formats**:
  - Multi-line ASCII banners, boxed frames, or dividers (`====`, `****`, `####`, `____`).
  - Redundant comments that restate what the code or JSX element already communicates.
  - Comments detailing file migration histories or temporary revision counts.
  - Relative Paths - ./ ../ and others

---

## 6. Verification Before Completion

Before submitting any work: This is next application so use only next terms as per official sources

1. Run `next lint` — Must exit with 0 errors and 0 warnings.
2. Run `next build` — Must successfully compile TypeScript and generate production pages.
3. Validate that `PUBLIC_APIS.md` and `MEMORY.md` accurately reflect all touched interfaces and decisions.
