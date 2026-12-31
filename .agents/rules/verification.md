# Comment Formatting & Verification Rules

Consult when adding comments or completing any task.

**Prerequisite**: Check [build-and-servers.md](./build-and-servers.md) before running `build` or verifying on a local server.

## Comments

- Use single-line centered section markers with balanced dashes (3–10 per side, ~50–65 chars total):
  - TS/JS: `// --- SECTION LABEL ---` and `// --- SECTION LABEL (END) ---`
  - CSS: `/* --- SECTION LABEL --- */` and `/* --- SECTION LABEL (END) --- */`
- Write brief inline comments only for non-obvious _why_. Omit ASCII banners/frames, redundant restatements, migration histories, and revision counts.

## Pre-Completion Gate

1. Run `npm run check` (`tsc --noEmit`, `npm run lint`, `npm run lint:boundaries`, `npm run lint:scrollbar`) and confirm 0 errors/warnings (note any pre-existing toolchain issue explicitly).
2. Run `npm run build` — automatically runs `npm run clean` (`scripts/clean-build-cache.mjs`) before compiling fresh production pages.
3. Confirm `PUBLIC_APIS.md` and `MEMORY.md` match all touched exported interfaces and design decisions.
4. Review edited and uncommitted files for unnecessary re-renders, dead code, and optimization opportunities, and provide a concise summary of all changes.

## Verification Skill Routing

Before final verification of edited or uncommitted files, load **only** the skills whose domain matches the actual diff—skip skills with no meaningful changes in their domain. All skills below are pre-approved:

| Changed Domain                                         | Skill(s)                                                                                        |
| :----------------------------------------------------- | :---------------------------------------------------------------------------------------------- |
| Code diff review (Standards & Spec)                    | `/code-review`                                                                                  |
| UI, CSS, layout, typography, or interactive components | `/a11y-debugging`, `/modern-web-guidance`, `/impeccable`, `/hallmark`, `/design-taste-frontend` |
| Module boundaries, component structure, or refactors   | `/codebase-design`, `/improve-codebase-architecture`, `/setup-ts-deep-modules`                  |
| Re-renders, dead code, bundles, WebGL, or load speed   | `/performance-optimization`                                                                     |
| LCP, slow page loads, or Core Web Vitals optimization  | `/debug-optimize-lcp`                                                                           |
| Memory leaks or heap snapshot diagnosis                | `/memory-leak-debugging`                                                                        |
| Security, input handling, headers, or dependency risk  | `/security-and-hardening`                                                                       |
| Domain terminology, `GLOSSARY.md`, or ADRs             | `/domain-modeling`                                                                              |
| Unresolved trade-offs or decision gates                | `/grill-me`, `/grill-with-docs`                                                                 |
| Unsure which skill or workflow fits                    | `/ask-matt`                                                                                     |
