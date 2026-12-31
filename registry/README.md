# Registry Deep Modules

Publishable interactive components showcased on `/component` live here — **physically isolated** from the Portfolio's own site components under `app/components/`.

```text
registry/
  <slug>/
    index.ts        ← public entry point (import ONLY from `@/registry/<slug>`)
    lib/            ← private implementation (hidden from outside)
    tests/          ← optional co-located tests (import only entry points)
```

Static runtime assets belonging to a registry component live under `public/registry/<slug>/` (for example `public/registry/living-sketch/pencil.glb`).

## Boundary Rules (`npm run lint:boundaries`)

1. **Entry-point boundary**: App code (`app/`) and site components (`app/components/`) may import only a registry module's root entry-point files (`@/registry/<slug>`), never files inside its subfolders.
2. **Intra-package freedom**: Files inside `registry/<slug>/lib/` may import each other freely, but reach sibling registry packages only through their root entry points.
3. **Tests through entry points**: Files under `registry/<slug>/tests/` may import root entry points and their own `tests/` fixtures, never subfolder internals.
4. **No cycles**: Circular dependencies are forbidden across both `app/` and `registry/`.

Avoid barrel files that re-export entire subtrees — expose small, explicit root entry points (`index.ts`, or specialized roots when needed) and hide internals in `lib/`.
