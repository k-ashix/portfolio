# 0009. Registry Component Physical Isolation

## Context

The `/component` showcase (`ComponentPage`) displays reusable interactive and 3D components intended for independent reuse and future `@ashix/*` shadcn distribution. Placing those source files and binary assets inside `app/components/ComponentPage/lib/` and `public/assets/` mixed publishable showcase code with the Portfolio's own site components.

## Decision

Physically isolate all publishable showcase components under a top-level `registry/<slug>/` directory (and their static assets under `public/registry/<slug>/`):

- `registry/frosted-folder/`
- `registry/color-sphere/`
- `registry/living-sketch/` (`public/registry/living-sketch/pencil.glb`)
- `registry/progressive-blur/`
- `registry/ui-controls/`

Enforce identical deep-module boundary rules on **both** `app/components` and `registry` via `.dependency-cruiser.cjs` (`npm run lint:boundaries` runs `depcruise app registry`). Outside callers import exclusively from `@/registry/<slug>` root entry points. All Framer Motion usage inside `registry/` uses `m` from `motion/react` to satisfy the app root's strict `<LazyMotion features={domAnimation} strict>`.

## Consequences

- `app/components/` remains strictly limited to the Portfolio website's own components.
- Deleting, publishing, or extracting any `RegistryComponent` touches only its `registry/<slug>/` folder and optional `public/registry/<slug>/` assets.
- Zero `motion` vs `m` runtime errors under `LazyMotion` strict mode.
- Cross-package deep imports and circular dependencies fail fast in `npm run lint:boundaries`.
