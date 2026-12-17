# Portfolio Project Rules & Engineering Standards

All contributors and automated agents in this repository (`Portfolio`) must follow these rules.

- **Framework & Naming**: Next.js (App Router), React 19, TypeScript, and Tailwind CSS. Prefer [nextjs.org](https://nextjs.org/) conventions for file structure and naming.
- **Import Paths**: Use `@/` path aliases (e.g., `@/app/components/Hero`) rather than relative parent paths (`../`), except where a framework API strictly requires relative paths (such as `next/font/local`).
- **App Versioning**: `"version": "V.YY.MMDD"`
  - `V` — Version (always ask before incrementing, e.g., `1`)
  - `YY` — Current 2-digit year (e.g., `2026` → `26`)
  - `MM` — Current 2-digit month (e.g., `12`)
  - `DD` — Current 2-digit day

---

## 1. Communication, Tone & Decision Gate

- **Tone**: Professional, clear, and direct, reflecting senior software engineering standards.
- **Jargon Ban**: Avoid artificial labeling, temporary milestones, or informal markers (e.g., `v1`, `v2`, `phase 1`, `bug 2`, `WIP`, `hack`, `quick fix`, or `migration note`).
- **Code Clarity**: Self-documenting code with precise domain naming takes precedence over comment narratives.
- **Option / Decision Gate (`❓ Q#`)**: Whenever a critical architecture, hook-target, UX, or safety decision is unstated, ask instead of guessing. Write questions in plain, human-friendly language with ranked choices and **1 line of impact on the next line under each option** explaining what it changes and how it affects the current solution:
  - `➡️` **Recommended / Yes** (word the question so `"yes"` accepts this option)
  - `🔀` **Alt 1 / Alt 2** (practical alternatives with distinct trade-offs)
  - `💡` **Novel** (when challenging the premise or proposing a native/hybrid approach)
- **Mandatory Markdown Block Spacing for Options**: Never put `➡️`, `🔀`, or `💡` choices on adjacent single-newline lines (Markdown collapses single newlines into one inline paragraph). Place `*Impact:*` on the next line using a Markdown line break (`\`), and separate the question and **every individual option** with a blank line (`\n\n`) so each choice renders as its own block:

  ```markdown
  ❓ **Q1** - **<Title>**: <Question body>

  ➡️ **Yes — <Recommended option>**\
  *Impact:* <1-line impact>

  🔀 **Alt 1: <Alternative 1>**\
  *Impact:* <1-line impact>

  🔀 **Alt 2: <Alternative 2>**\
  *Impact:* <1-line impact>

  💡 **Novel: <Novel option>**\
  *Impact:* <1-line impact>
  ```

---

## 2. Deep Module Boundaries & Public API Policy

Every component directory under `app/components/` operates as a deep module (see `app/components/README.md`):

- **Entry-Point Barriers**: Each feature directory exposes small root entry points (e.g., `index.ts`, plus stylesheet entry points where needed) that act as its sole public barrier.
- **Import Rules**: External consumers must import from `@/app/components/<Feature>` (e.g., `@/app/components/SphereShowcase`), never from internal `lib/` or `tests/` files (enforced by `npm run lint:boundaries`).
- **Public API Documentation**: Any modification to exported types, components, props, or event signatures must be updated simultaneously in `PUBLIC_APIS.md` and logged in `MEMORY.md`.

---

## 3. React 19 & Next.js Standards

- **RSC + `"use client"` Boundary Safety**: Every component utilizing browser APIs (`window`, `document`, `requestAnimationFrame`, `ResizeObserver`, `gsap`) must declare `"use client"` at the top of the file. Never import plain selector/config objects (like `data-*` target maps) into Server Components from `"use client"` modules—keep shared constants in non-client files.
- **Ref Access Rules (`react-hooks/refs`)**: Never read or write `ref.current` during the render phase. Contain all ref mutations and imperative operations inside `useEffect`, callbacks, or event listeners.
- **Lifecycle Cleanup & Memory Leak Prevention**: Every subscription, event listener, `ResizeObserver`, GSAP tween, WebGL resource, or `requestAnimationFrame` loop must be torn down and canceled in the effect's cleanup return function.
- **Dependency Arrays**: All hooks (`useEffect`, `useCallback`, `useMemo`) must declare complete dependency arrays without suppressing ESLint `exhaustive-deps` rules.

---

## 4. Modern Web, CSS & Design Systems

- **CSS Tokens**: Centralize design tokens using semantic CSS custom properties scoped under `:root` or component containers.
- **Viewport & Overflow Rules**:
  - Apply `overflow-x: clip;` on root layout containers (`html`, `body`).
  - Never use `overflow: hidden;` on the page body to mask horizontal layout blowouts.
  - Never use `100vw` for full-width containers; prefer `100%` with fluid gutters using `clamp()`.
- **Hardware Acceleration**: Use GPU-accelerated transforms (`translate3d`, `scale`) with `will-change` hints for high-frequency interactive elements to prevent layout thrashing.
- **Accessibility (a11y)**:
  - Always respect `@media (prefers-reduced-motion: reduce)`: skip spatial motion, settle immediately to theme-resolved colors, and preserve essential content and status.
  - Ensure interactive stages feature semantic roles (`role="region"`, `role="application"`) and descriptive `aria-label` attributes.
- **No Invented Strokes, Outlines, or Focus Rings**:
  - Never invent unrequested outlines, strokes, borders, or focus rings (`outline`, `border`, `box-shadow` rings) on buttons, cards, or interactive elements.
  - Keyboard focus (`:focus-visible`) must remain visually distinguishable using **fill color shifts only**—never rings, outlines, or borders.
  - Apply strokes only when explicitly specified by the design (such as the front stroke-only text layer in the Hero 3-layer stack).
- **Color Token Discipline**:
  - `#000000` is the sole pure black token.
  - White/light surfaces currently use an off-white placeholder (`#F5F5F0`) with explicit comments marking it as a placeholder tone to be finalized later.
- **Texture Separation**: Background layers may carry subtle texture; typography and foreground portrait/media assets must remain completely free of texture.
- **Typography**: Use the local `Jost` font family (`assets/fonts/jost/`), with weight `900` (`Jost-900-Black.ttf`) for Hero display typography, alongside `app/fonts.ts` tokens.
- **Opt-In Modules**: `app/components/TextReveal` — only use this module inside `TitleBand` (used by `About` and `Engineering`) or when explicitly told.

---

## 5. Motion & Scroll Choreography Rules

1. **Match the timeline to the trigger**:
   - Use **scroll-scrubbed** animations (`GSAP ScrollTrigger` with `Lenis` synced at priority `true` on `gsap.ticker`, `once = false`) for below-the-fold section reveals so motion tracks scroll velocity instead of lagging behind on fast flicks.
   - Reserve **clock-driven** animations (`motion/react`) for above-the-fold initial entrances and discrete UI state transitions (hover, focus, menus, `Shade` switches).
   - Use established motion libraries (`gsap`, `lenis`, `motion/react`) for DOM UI motion rather than hand-rolled CSS keyframe loops or custom DOM `requestAnimationFrame` engines (dedicated Three.js WebGL canvases like `SphereShowcase` and `MeshSimulation` manage their own demand-driven WebGL render loops).
2. **Keep scrolled content legible on fast travel**: Never gate below-the-fold content at `opacity: 0` behind long clock delays; start scroll-scrubbed entrances partially visible and complete them while the content is comfortably in view.
3. **Avoid double-smoothing & GPU-CPU snapping**: When `Lenis` owns scroll smoothing, keep `ScrollTrigger` scrub minimal/direct, promote animated text/SVG texture layers to GPU (`force3D` / `translate3d`), and avoid animating `text-shadow` or layout-shifting transforms on scrubbed character splits.
4. **Respect `prefers-reduced-motion: reduce`**: Always skip spatial motion and settle immediately to theme-resolved colors when reduced motion is active.

---

## 6. No-Scrollbar Policy

1. **Zero visible scrollbars**: The root document (`html, body` in `app/globals.css`) and any scrollable container in `app/` must never render a visible scrollbar in WebKit, Blink, or Gecko.
   - `app/globals.css` must define `scrollbar-width: none;` on `html, body` (for Safari 18.2+ WebKit, Chromium 121+, Firefox) alongside `::-webkit-scrollbar { display: none; }`.
   - Any component CSS rule with `overflow: auto|scroll` (or `overflow-x`/`overflow-y`) must include `scrollbar-width: none;`, and any Tailwind `overflow-*-auto|scroll` class must pair with `scrollbar-none` or `[scrollbar-width:none]`.
   - Never use `scrollbar-width: auto|thin`, `scrollbar-color`, `scrollbar-thin`, or `scrollbar-auto` in `app/`.
2. **Automated enforcement**: Run `npm run lint:scrollbar` (also included in `npm run check` and `.husky/pre-commit`) implemented in `scripts/check-no-scrollbar.mjs`.

---

## 7. Comment Formatting Guidelines

- **Allowed Formats**:
  - Single-line centered section markers:
    - TypeScript / JavaScript: `// --- SECTION LABEL ---` and `// --- SECTION LABEL (END) ---`
    - CSS: `/* --- SECTION LABEL --- */` and `/* --- SECTION LABEL (END) --- */`
  - Balanced dashes per side (3 to 10 dashes), keeping overall line length compact (~50–65 characters).
  - Concise inline comments explaining non-obvious logic (why, not what).
- **Banned Formats**:
  - Multi-line ASCII banners, boxed frames, or dividers (`====`, `****`, `####`, `____`).
  - Redundant comments that restate what the code or JSX element already communicates.
  - Comments detailing file migration histories or temporary revision counts.

---

## 8. REA Tooling & Asset Collection

This repository (`Portfolio`) includes a repository-scoped installation of **REA (Reverse Engineer Anything)** by `morluto/rea` (`node_modules/rea-agents`):

- **CLI Commands**:
  - `npm run rea -- <command>`: Run any REA command
  - `npm run rea:analyze -- <target>`: Analyze an application, binary, or package
  - `npm run rea:web -- <url>`: Capture and analyze web bundles
  - `npm run rea:js -- <dir>`: Analyze JavaScript/Electron applications
  - `npm run rea:recover-js -- <dir>`: Recover clean JavaScript sources
  - `npm run rea:collect -- <target>`: Run the automated asset collector script to extract media, styles, scripts, and evidence into `assets/`
- **MCP Server**: Configured in `.agents/plugins/rea/mcp_config.json`, `.cursor/mcp.json`, `.vscode/mcp.json`, and `.mcp.json` (Server ID: `rea`).
- **Agent Skill**: `.agents/skills/reverse-engineer-anything/SKILL.md`.
- **Asset Directory Conventions**:
  - `assets/images/`: Images, icons, SVGs, logos, graphics, and screenshots
  - `assets/fonts/`: Web fonts (`.woff2`, `.ttf`, `.woff`, `.otf`)
  - `assets/styles/`: Extracted CSS, stylesheets, and design tokens
  - `assets/scripts/`: Client-side libraries, widgets, or animations
  - `assets/extracted/`: Decompiled or recovered source code
  - `assets/evidence/`: REA analysis reports, graphs, and structured JSON evidence
- **Containment Rules**: Keep all analysis, extraction, and asset management inside this repository; store gathered assets under `assets/` and evidence in `assets/evidence/`; do not modify external global agent configuration files unless explicitly requested.

---

## 9. Verification Before Completion

Before submitting any work (using official Next.js App Router terminology):

1. Run `npm run check` (`tsc --noEmit`, `npm run lint`, `npm run lint:boundaries`, `npm run lint:scrollbar`) — must exit with 0 errors and 0 warnings.
2. Run `npm run build` — must compile TypeScript and generate production pages cleanly.
3. Validate that `PUBLIC_APIS.md` and `MEMORY.md` accurately reflect all touched interfaces and decisions.
