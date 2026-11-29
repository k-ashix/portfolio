# Portfolio Project Guidelines & REA Asset Collection

This repository (`Portfolio`) is equipped with a repository-scoped installation of **REA (Reverse Engineer Anything)** by `morluto/rea`.

## REA Tooling & Capabilities

- **Local Scope**: REA is installed directly in this repository (`node_modules/rea-agents`).
- **CLI Commands**:
  - `npm run rea -- <command>`: Run any REA command
  - `npm run rea:analyze -- <target>`: Analyze an application, binary, or package
  - `npm run rea:web -- <url>`: Capture and analyze web bundles
  - `npm run rea:js -- <dir>`: Analyze JavaScript/Electron applications
  - `npm run rea:recover-js -- <dir>`: Recover clean JavaScript sources
  - `npm run rea:collect -- <target>`: Run the automated asset collector script to extract media, styles, scripts, and evidence into `assets/`
- **MCP Server**:
  - Configured in `.agents/plugins/rea/mcp_config.json`, `.cursor/mcp.json`, `.vscode/mcp.json`, and `.mcp.json`.
  - Server ID: `rea`
- **Agent Skill**:
  - Located at `.agents/skills/reverse-engineer-anything/SKILL.md`.
  - Supports reverse engineering native binaries, web bundles, Electron apps, Android APKs, and .NET assemblies.

## Asset Directory Conventions

When inspecting targets or collecting assets for the portfolio, organize extracted materials into the following folders:

- `assets/images/`: Images, icons, SVGs, logos, graphics, and screenshots
- `assets/fonts/`: Web fonts (`.woff2`, `.ttf`, `.woff`, `.otf`)
- `assets/styles/`: Extracted CSS, stylesheets, and design tokens
- `assets/scripts/`: Client-side libraries, widgets, or animations
- `assets/extracted/`: Decompiled or recovered source code
- `assets/evidence/`: REA analysis reports, graphs, and structured JSON evidence

## Rules for Agents

1. Keep all analysis, extraction, and asset management contained within this repository.
2. Store gathered assets under `assets/` and keep evidence in `assets/evidence/`.
3. Do not modify external global agent configuration files unless explicitly requested.

## Motion & Scroll Choreography Rules

1. **Match the timeline to the trigger**:
   - Use **scroll-scrubbed** animations (`GSAP ScrollTrigger` with `Lenis` synced at priority `true` on `gsap.ticker`, `once = false`) for below-the-fold section reveals so motion tracks the user's scroll velocity instead of lagging behind on fast flicks.
   - Reserve **clock-driven** animations (`motion/react`) for above-the-fold initial entrances and discrete UI state transitions (hover, focus, menus, theme/`Shade` switches).
2. **Keep scrolled content legible on fast travel**: Never gate below-the-fold content at `opacity: 0` behind long clock delays; start scroll-scrubbed entrances partially visible and complete them while the content is comfortably in view.
3. **Avoid double-smoothing & GPU-CPU snapping**: When `Lenis` owns scroll smoothing, keep `ScrollTrigger` scrub minimal/direct, promote animated text/SVG texture layers to GPU (`force3D` / `translate3d`), and avoid animating `text-shadow` or layout-shifting transforms on scrubbed character splits.
4. **RSC + `"use client"` boundary safety**: Never import plain selector/config objects (like `data-*` target maps) into Server Components from `"use client"` modules—keep shared constants in non-client files.
5. **Respect `prefers-reduced-motion: reduce`**: Always skip spatial motion and settle immediately to theme-resolved colors when reduced motion is active.

## No-Scrollbar Policy

1. **Zero visible scrollbars**: The root document (`html, body` in `app/globals.css`) and any scrollable container in `app/` must never render a visible scrollbar in WebKit, Blink, or Gecko.
   - `app/globals.css` must define `scrollbar-width: none;` on `html, body` (for Safari 18.2+ WebKit, Chromium 121+, Firefox) alongside `::-webkit-scrollbar { display: none; }`.
   - Any component CSS rule with `overflow: auto|scroll` (or `overflow-x`/`overflow-y`) must include `scrollbar-width: none;`, and any Tailwind `overflow-*-auto|scroll` class must pair with `scrollbar-none` or `[scrollbar-width:none]`.
   - Never use `scrollbar-width: auto|thin`, `scrollbar-color`, `scrollbar-thin`, or `scrollbar-auto` in `app/`.
2. **Automated enforcement**: Run `npm run lint:scrollbar` (also included in `npm run check` and `.husky/pre-commit`) implemented in `scripts/check-no-scrollbar.mjs`.
