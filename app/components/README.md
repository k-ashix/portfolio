# Component Deep Modules

Each folder under `app/components/` is a **deep module**: behaviour is hidden behind small root entry-point files.

```
app/components/
  <name>/
    index.ts        ← entry point (public). Import this from outside.
    lib/            ← implementation: hidden from outside, free to import each other.
    tests/          ← co-located tests + fixtures (a subfolder, so private).
```

Expose several small root entry points (`index.ts`, `client.ts`, etc.) when needed instead of re-exporting an entire subtree through one giant barrel file.

## Boundary Rules (`npm run lint:boundaries`)

1. **Entry-point boundary**: App code outside `app/components/` may import only a component's root entry points, never files inside its subfolders.
2. **Intra-package freedom**: Files inside a component module may import each other freely, but reach other component modules only through their root entry points.
3. **Tests through entry points**: Files under `<component>/tests/` may import root entry points and their own `tests/` fixtures, never subfolder internals.
4. **No cycles**: Circular dependencies are forbidden across `app/`.
