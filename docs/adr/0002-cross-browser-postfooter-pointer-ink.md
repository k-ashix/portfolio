# Cross-browser SVG clipping for PostFooter PointerInk

- **Status**: accepted

We render the `PostFooter` `PointerInk` displacement filter (`feTurbulence` + `feDisplacementMap` + `feGaussianBlur` + `feComponentTransfer`) on visible `<g>`-wrapped `<circle>` elements clipped by `<clipPath><text>`, translating each circle via `transform="translate(x y)"` rather than placing filtered primitives inside `<mask>` or sniffing `navigator.userAgent`.

Applying an SVG `<filter>` inside `<mask>` and mutating `cx`/`cy` attributes directly triggers paint-invalidation stalls in Firefox (Gecko) and filter drops in Safari (WebKit), which previously forced a user-agent fallback (`supportsMaskFilter()`) that rendered plain circles. Wrapping each circle in a stationary filtered `<g>` keeps the `feTurbulence` field anchored to the stage while preserving Chrome's exact visual silhouette identically across Blink, Gecko, and WebKit.
