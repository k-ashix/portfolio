# Motion & Scroll Choreography Rules

Consult when adding or tuning animations, `GSAP`, `Lenis`, `motion/react`, or WebGL loops.

- **Match Timeline to Trigger**:
  - Below-the-fold reveals: scroll-scrubbed `GSAP ScrollTrigger` synced with `Lenis` (`priority: true` on `gsap.ticker`, `once = false`) so motion tracks scroll velocity.
  - Above-the-fold entrances & discrete UI states (hover, focus, menus, `Shade` switches): clock-driven `motion/react`.
  - Use `gsap`, `lenis`, and `motion/react` for DOM motion; reserve custom `requestAnimationFrame` loops for dedicated Three.js WebGL canvases (`SphereShowcase`, `MeshSimulation`).
- **Fast-Travel Legibility**: Start below-the-fold scroll-scrubbed entrances partially visible and finish while comfortably in view, avoiding `opacity: 0` gated behind long clock delays.
- **Avoid Double-Smoothing**: When `Lenis` owns scroll smoothing, keep `ScrollTrigger` scrub minimal/direct, promote animated text/SVG texture layers with `force3D` / `translate3d`, and avoid animating `text-shadow` or layout-shifting properties on character splits.
- **Reduced Motion**: Follow [ui-design.md](./ui-design.md) — skip spatial motion and settle immediately to theme-resolved colors when `prefers-reduced-motion: reduce` is active.

## Motion Skill Routing

Load **only** the skills matching the motion problem—use meaningfully, never blindly. All skills below are pre-approved:

| When                                                            | Skill(s)                 |
| :-------------------------------------------------------------- | :----------------------- |
| Coordinated staggers, hero entrances, or multi-part transitions | `/choreograph`           |
| Drag, swipe, sheet, or rubber-band gestures                     | `/gestures`              |
| Frame drops, jank, or composite/GPU budget checks               | `/animation-performance` |
| Auditing motion across the app (read-only plan)                 | `/improve-animations`    |
| Removing unnecessary, slow, or distracting motion               | `/remove-animations`     |
| Naming a vague animation or motion effect                       | `/animation-vocabulary`  |
