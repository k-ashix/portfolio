# Architecture & React 19 Rules

Consult when creating, modifying, or importing modules under `app/components/` or crossing Server/Client boundaries.

## Deep Module Boundaries

Every directory under `app/components/` is a deep module (see `app/components/README.md`):

- **Entry-Point Barrier**: Import exclusively from `@/app/components/<Feature>` (never internal `lib/` or `tests/` paths). Enforced by `npm run lint:boundaries`.
- **Public API Sync**: Update `PUBLIC_APIS.md` and `MEMORY.md` in the same change whenever exported types, components, props, or event signatures change.
- **Opt-In Modules**: `app/components/TextReveal` is scoped to `TitleBand` (`About`, `Engineering`) unless explicitly requested.

## React 19 & Next.js App Router

- **RSC + `"use client"` Seam**: Declare `"use client"` at the top of any module calling browser APIs (`window`, `document`, `requestAnimationFrame`, `ResizeObserver`, `gsap`). Keep shared constants and `data-*` selector maps in non-client modules so Server Components can import them safely.
- **Ref Safety (`react-hooks/refs`)**: Restrict all `ref.current` reads and writes to `useEffect`, callbacks, or event listeners—never during render.
- **Lifecycle Cleanup**: Tear down every subscription, listener, `ResizeObserver`, GSAP tween, WebGL resource, and `requestAnimationFrame` loop in the effect cleanup return.
- **Hook Dependencies**: Declare complete dependency arrays on `useEffect`, `useCallback`, and `useMemo` without suppressing `exhaustive-deps`.

## Architecture Skill Routing

Load **only** the skills matching the task—use meaningfully, never blindly. All skills below are pre-approved:

| When                                                                   | Skill(s)                                                                       |
| :--------------------------------------------------------------------- | :----------------------------------------------------------------------------- |
| Deep modules, interface design, or structural refactors                | `/setup-ts-deep-modules`, `/codebase-design`, `/improve-codebase-architecture` |
| Domain terminology, `GLOSSARY.md`, or ADRs                             | `/domain-modeling`                                                             |
| Untrusted input, auth, storage, headers, or dependency risk            | `/security-and-hardening`                                                      |
| Memory leaks, high memory, or uncleaned listeners/WebGL resources      | `/memory-leak-debugging`                                                       |
| Multi-step coordination, codebase orientation, or clarifying ambiguity | `/chief-of-staff`, `/wayfinder`, `/wait-what`                                  |
