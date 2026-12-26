# UI, CSS, Design Tokens & No-Scrollbar Rules

Consult when editing stylesheets, tokens, layouts, typography, focus states, textures, accessibility, or scroll containers.

## CSS & Layout

- **Design Tokens**: Define semantic CSS custom properties under `:root` or component scopes.
- **Viewport & Overflow**: Apply `overflow-x: clip` on root containers (`html`, `body`). Use `100%` width with fluid `clamp()` gutters rather than `100vw`, and keep `overflow: hidden` off `body`.
- **GPU Compositing**: Animate `translate3d` / `scale` with `will-change` only on high-frequency interactive elements.

## Visual & Token Discipline

- **Fill-Only Focus & No Invented Chrome**: Use **background fill shifts only** for `:focus-visible`. Omit unrequested borders, outlines, strokes, or `box-shadow` focus rings; apply strokes only where explicitly specified (e.g., Hero's front stroke-only text layer).
- **Color Tokens**: `#000000` is the sole pure black token. Light surfaces use placeholder `#F5F5F0` marked with a comment to be finalized later.
- **Texture Separation**: Apply subtle textures only to background layers; keep typography and foreground media texture-free.
- **Typography**: Use local `Jost` `.woff2` (`assets/fonts/jost/`, weight `900` `Jost-900-Black.woff2` for Hero display) alongside `app/fonts.ts` tokens.

## Accessibility & Reduced Motion

- Honor `@media (prefers-reduced-motion: reduce)`: skip spatial motion, settle immediately to theme-resolved colors, and preserve content/status.
- Give interactive stages semantic roles (`role="region"`, `role="application"`) and descriptive `aria-label` attributes.

## UI Skill Routing

For larger UI changes, new features, or structural visual decisions (skip for trivial 1-line tweaks), load **only** the skills matching the task—never load all blindly. Combine multiple skills only when a change spans their domains. All skills below are pre-approved:

| When                                                                    | Skill(s)                                             |
| :---------------------------------------------------------------------- | :--------------------------------------------------- |
| Nearly all UI changes (contrast, focus, semantics, keyboard navigation) | `/a11y-debugging`                                    |
| New pages, features, visual hierarchy, psychology, or redesigns         | `/hallmark`, `/impeccable`, `/design-taste-frontend` |
| Modern HTML, CSS, or DOM APIs and browser best practices                | `/modern-web-guidance`                               |
| Component polish, hover/press states, micro-details                     | `/emil-design-eng`                                   |
| Drag, swipe, fling, or sheet interactions                               | `/gestures`                                          |
| Rapid open/close transitions that must stay interruptible               | `/interrupt-ui`                                      |
| Layout shifts (CLS), late fonts/images, or jumping controls             | `/fix-layout-shift`                                  |
| Worst-case data, long text, empty states, or edge-case stress tests     | `/break-ui`                                          |
| Identifying where motion earns its place (read-only audit)              | `/find-animation-opportunities`                      |
| Mobile web feel (touch, `100vh`, safe areas, sticky hover)              | `/mobile-native`                                     |
| Choosing a UI dependency (dialog, toast, drawer, etc.)                  | `/pick-ui-library`                                   |
| Researching UI prior art and references before building                 | `/ui-research`                                       |
| Interactive visual diagrams, walkthroughs, or UI artifacts              | `/generative_ui`                                     |

## No-Scrollbar Policy

- Keep scrollbars hidden across WebKit, Blink, and Gecko: `scrollbar-width: none` on `html, body` (plus `::-webkit-scrollbar { display: none }`).
- Pair every `overflow: auto|scroll` CSS rule with `scrollbar-width: none`, and every Tailwind `overflow-*-auto|scroll` utility with `scrollbar-none` or `[scrollbar-width:none]`.
- Enforced by `npm run lint:scrollbar` (`scripts/check-no-scrollbar.mjs`).
