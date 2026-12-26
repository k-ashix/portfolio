# Build & Dev/Production Server Rules

Consult **before** starting, stopping, restarting, or building any local dev or production server.

## Port Allocation

- **`3000` (`master` only)**: Reserved strictly for `master` (dev and production). Never start, kill, or modify a server on `3000` from any feature branch, sub-branch, or worktree.
- **`3001` (all non-`master` branches)**: Always start branch dev/production servers on `3001` (`npm run dev -- -p 3001`, `npm start -- -p 3001`).
  - If `3001` is already in use by a stale process, **terminate the process on `3001` and restart on `3001` without asking for confirmation** (pre-approved) rather than hopping to another port.
- **`3002` (side-by-side comparison only)**: Use `3002` only when actively comparing a second server directly against an active `3001` server. Avoid any other port (`3003+`, random ports).

## Fresh Production Builds

- Always clean stale build and cache artifacts before every production build (`npm run clean` via `scripts/clean-build-cache.mjs` removes `.next`, `.next-profiles`, `out`, `build`, `node_modules/.cache`, and root `*.tsbuildinfo`).
- `npm run build`, `npm run build:profile`, and `npm start` invoke `npm run clean` automatically so served production output always reflects the latest changes.
- Verify production changes against the freshly built server on the branch's assigned port (`3001`, or `3000` on `master`).

## Dependencies

- **Package manager**: Use `npm` exclusively (not `pnpm`, `bun`, or `yarn`).
- **Isolated worktree installs**: Install each branch/worktree's own `node_modules` directly with `npm ci` (no symlinking from another checkout). Proceeding directly with `npm ci` when `node_modules` is missing is pre-approved.
