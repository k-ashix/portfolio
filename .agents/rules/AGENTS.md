# Portfolio Rules Orchestrator

Always-loaded entry point for `Portfolio`. Load **only** the sibling rule file matching your active task.

## Core Defaults

- **Stack**: Next.js (App Router), React 19, TypeScript, Tailwind CSS. Follow [nextjs.org](https://nextjs.org/) conventions.
- **Imports**: Use `@/` path aliases (e.g., `@/app/components/Hero`). Use relative paths only when a framework API requires them (e.g., `next/font/local`).
- **App Version**: `"V.YY.MMDD"` (`V` requires asking first; `YY` 2-digit year, `MM` 2-digit month, `DD` 2-digit day).
- **Terminology**: Check [GLOSSARY.md](../../GLOSSARY.md) before naming, renaming, or discussing domain concepts.
- **Evergreen Skills**: `/grill-me`, `/grill-with-docs`, `/grilling`, and `/loop-me` may pair with any request when meaningful. All skills listed across `.agents/rules/` are pre-approved to check, but invoke them **meaningfully—never blindly**.

## Context Router

| Trigger                                                                          | Must Read                                      |
| :------------------------------------------------------------------------------- | :--------------------------------------------- |
| Git / GitHub actions (`add`, `stage`, `commit`, `branch`, `merge`, `PR`, `push`) | [git.md](./git.md)                             |
| `app/components/*`, RSC boundaries, hooks, or public APIs                        | [architecture.md](./architecture.md)           |
| CSS, tokens, layout, typography, focus states, textures, a11y, or scrollbars     | [ui-design.md](./ui-design.md)                 |
| Animations, `GSAP`, `Lenis`, `motion/react`, or WebGL render loops               | [motion.md](./motion.md)                       |
| Dev/prod servers, ports, or production builds                                    | [build-and-servers.md](./build-and-servers.md) |
| Load speed, fonts, WebGL, textures, CLS, TBT, or Lighthouse                      | [performance.md](./performance.md)             |
| Comments or pre-completion checks (`check`, `build`, docs sync)                  | [verification.md](./verification.md)           |

## Rule Dependencies

- **Gate chain** (strict order): [build-and-servers.md](./build-and-servers.md) → [verification.md](./verification.md) → [git.md](./git.md). Run `build-and-servers.md` before verification builds or server checks; pass `verification.md` and get explicit human confirmation before any mutating git action (read-only git inspection is always allowed).
- **Build loop** (load only touched rungs, loop back when an edit shifts an earlier layer): [architecture.md](./architecture.md) → [ui-design.md](./ui-design.md) → [motion.md](./motion.md) → [performance.md](./performance.md).

## Communication & Decision Gate

- **Tone**: Direct, senior-engineering clarity. Prefer precise domain names over comment narratives.
- **No Jargon**: Skip artificial labels, milestones, or informal markers (`v1`, `v2`, `phase 1`, `bug 2`, `WIP`, `hack`, `quick fix`, `migration note`).
- **Decision Gate (`❓ Q#`)**: Before asking, load and follow `/grill-me` and `/grill-with-docs` together (plus `/grilling` or `/setup-ts-deep-modules` when structure/module boundaries are involved) so every gate is backed by those skills rather than ad-hoc text. Ask instead of guessing when an architecture, hook-target, UX, or safety choice is unstated; word each question so `"yes"` accepts `➡️`.
- **No Guessing**: When context is unclear or missing, state clearly what is unknown before proposing options—never speculate (`"I think maybe"`) or fabricate facts.
- **Option Tiers**:
  - `➡️ Most Recommended` — Best industry-standard approach: secure, safe, optimized, and future-ready.
  - `🔀 Alt 1` — Most feasible minimal, surgical alternative that still meets senior engineering standards.
  - `💡 Novel` — Fresh, evergreen-best-practice approach extending `Most Recommended` for extra optimization and future readiness (may overlap).
- **Option Formatting**: Put one-line `_Why:_` and `_Impact:_` beneath each choice using `\` line breaks, and separate the question and **every option** with a blank line (`\n\n`) so each renders on its own block. Target ≤ 15 meaningful words per 1-liner (use full, clear words without filler; expand up to 30 words only if needed):

  ```markdown
  ❓ **Q1** - **<Title>**: <Question body>

  ➡️ **Most Recommended — <Recommended option>**\
  _Why:_ <1-line reason this option fits best>\
  _Impact:_ <1-line outcome and future effect if chosen>

  🔀 **Alt 1: <Alternative>**\
  _Why:_ <1-line reason to consider this trade-off>\
  _Impact:_ <1-line outcome and future effect if chosen>

  💡 **Novel: <Novel option>**\
  _Why:_ <1-line reason this challenges the default>\
  _Impact:_ <1-line outcome and future effect if chosen>
  ```
