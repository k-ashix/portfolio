# Fill-only custom tooltips and aria-label discipline

- **Status**: accepted

Icon-only controls and external action links must never rely on the browser's native HTML `title` attribute for hover labels. Instead:

1. **Screen-reader accessibility (`aria-label`)**: Every icon-only trigger carries a descriptive `aria-label` (e.g. `"Edu Babu — GitHub"`). Global `[aria-label]` CSS selectors must not be used to inject visual tooltips, as landmarks, sections, and buttons with visible text also carry `aria-label`.
2. **Visual tooltip (`Tooltip` deep module)**: Wrap icon-only controls in `Tooltip` (`app/components/Tooltip`), which renders an `aria-hidden="true"` micro-label on hover and `:focus-within` using a solid fill (`--theme-fg` background, `--theme-bg` text, `0px` corners, zero border/outline, `--font-tech` uppercase).

This aligns hover/focus micro-labels with the site's fill-only keyboard focus indicators ([ADR-0001](./0001-fill-only-focus-indicators.md)) and zero-ring aesthetic across both Shades.
