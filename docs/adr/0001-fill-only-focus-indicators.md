# Fill-only keyboard focus indicators

- **Status**: accepted

All interactive controls suppress browser-native outlines and box-shadow focus rings (`outline: none; box-shadow: none;`), while `:focus-visible` uses a distinct background fill-color shift (`--theme-btn-focus-bg` / `--theme-btn-active-focus-bg`) instead of a ring.

This balances the site's strict zero-ring visual aesthetic with WCAG 2.4.7 keyboard focus visibility, ensuring future contributors do not add focus rings or remove `:focus-visible` contrast entirely.
