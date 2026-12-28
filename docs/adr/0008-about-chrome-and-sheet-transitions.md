# `/about` Route-Scoped Chrome & Symmetric Cover/Uncover Sheet Transitions

- **Status**: accepted

`/about` owns its own drafting-rail chrome (`data-route="about"` inside `Navbar`) and acts as the single moving sheet for both entry and exit (`/` and other routes stay stationary underneath; `Hero` and `MobileNav` remain untouched).

## 1. Responsive Chrome (Scoped to `data-route="about"`)

Shared geometry and hairline tokens (`--about-rail-max: 780px`, `--about-rail-line`) live in `app/globals.css` so `Navbar.css` and `AboutPage.css` stay locked pixel-for-pixel:

- **Desktop (`>= 1024px`)**: Keeps `OPEN TO NEW WORK` + `ShadeToggleButton` inside the left cell of the centered `780px` rail, and anchors a `40px` (`20px` icon) `←` back button `18px` left of the rail.
- **Wide tablets (`868px–1023px`)**: Replaces `OPEN TO NEW WORK` with the static `AshixSignatureMark` (`@/app/components/BrandMark`) and centers `←` and `ShadeToggleButton` symmetrically inside the left and right outer gutters.
- **Narrow tablets (`640px–867px`)**: Tucks `←` and `ShadeToggleButton` into `44px` left/right rail cells so nothing overlaps `CONTACT`.
- **Mobile (`<= 639px`)**: Hides the 4-cell link grid and renders a single minimal row inside a `0.5rem` side inset — `[←] [AshixSignatureMark]` on the left, `[44px GitHub] | [44px ShadeToggleButton]` separated by a short centered `16px` hairline on the right. `MobileNav` is left untouched for all other routes.

## 2. Symmetric Cover / Uncover Transitions

- **Cover (entering `/about`)**: `.about-page`, `.navbar-shell[data-route="about"]`, and `.about-shade-toggle` slide in together right-to-left (`680ms var(--ease-s-curve) backwards`, synced with `S_CURVE_EASE` in `app/lib/motion.ts`) with per-cell `navbar-cell-enter` disabled on `/about` so the entire screen moves as one solid sheet.
- **Uncover (exiting `/about`)**: `app/lib/about-route-transition.ts` exposes a single deep seam (`interceptAboutExitClick`, `exitAboutWithTransition`, `notifyAboutExited`) shared by every `/about` exit control (`←`, `AshixSignatureMark`, `Navbar`/`Footer` links, and desktop/tablet empty-space double-click/double-tap via `AboutDoubleClickHome`, disabled on mobile `< 640px`). It wraps `router.push(href)` inside `document.startViewTransition()` strictly scoped under `:root[data-route-transition="exit-about"]`:
  - `::view-transition-old(root)` (`/about` snapshot, `z-index: 60`) slides out left-to-right (`0 → 100%`, `680ms var(--ease-s-curve)`).
  - `::view-transition-new(root)` (incoming route, `z-index: 1`) reveals softly underneath (`opacity: 0.58 → 1`, `680ms var(--ease-calm)`).
- **Commit synchronization**: `useNavbarState` calls `notifyAboutExited()` inside `useLayoutEffect` right as the destination route commits (with a `450ms` safety fallback) so the incoming snapshot always captures the committed page instead of a blank or stale frame.
- **Isolation & fallback**: Strictly isolated from `Shade` switching (`:root[data-theme-reveal="pixel"]`, `data-theme-switching="true"`). Falls back cleanly to plain `router.push(href)` when View Transitions are unsupported or `prefers-reduced-motion: reduce` is active.

The previous `route-return-from-left` slide on `/` was removed because it moved `/` across an empty background void after `/about` had already unmounted.
