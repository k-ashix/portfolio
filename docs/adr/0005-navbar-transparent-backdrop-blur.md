# Transparent Navbar with saturated backdrop blur and unified dropdown surface

- **Status**: accepted

The `Navbar` top bar (`.navbar-frame`) uses a pure `0%` fill (`background-color: transparent`) with `backdrop-filter: blur(12px) saturate(140%)` rather than an opaque `--theme-bg` fill:

1. **Zero-tint backdrop blur**: At `y = 0` over `--theme-bg`, the bar appears identical to the page canvas. When content scrolls underneath, `blur(12px) saturate(140%)` blurs and naturally saturates the actual underlying colors without imposing a pre-defined tint.
2. **Backdrop-Root isolation**: `backdrop-filter` is applied to `.navbar-frame::before` rather than `.navbar-frame` itself so child `.navbar-dropdown-panel` and `.navbar-mobile-drawer` elements (positioned at `top: 100%`) are not trapped inside a parent Backdrop Root and can independently blur the page behind them.
3. **Scroll-adaptive contrast & unified ecosystem**: `Navbar` sets `data-scrolled={hasScrolledPastHero}`, stepping `--navbar-text` from `--theme-muted` to `--theme-fg` once scrolled past `Hero`. Open dropdowns and the mobile drawer share the exact same `transparent` (`0%` fill), `backdrop-filter`, `--navbar-border`, and `<PaperTexture />` as the top bar (with `.navbar-subitem` using `--theme-fg` for legibility), while active/open cells retain their solid `--navbar-hover-bg` fill and `@supports not` falls back to opaque `--theme-bg`.
