# Locked Mobile & Tablet Sphere Card Reveal and Close Choreography

- **Status**: accepted

The `SphareShowcaseCard` story modal and WebGL2 ribbon flight timings on mobile (`< 768px`) and tablet (`768px–1023px`) are calibrated and locked—do not modify these timings, curves, or stagger values without explicit confirmation:

1. **Vertical-Layout Ribbon Profile (`mobileBreakpoint: 1024`)**: Tablets (`768px–1023px`) share the vertical stacked card-above-text layout (`< lg`) and therefore use `MOBILE_RIBBON_CONFIG` (`diagonalShear: 0`, `bank: 0`, `flyWaveDepth: 0.1`) rather than the desktop diagonal-shear profile.
2. **Tablet Opening Flight (`1560ms` + C2 `quinticStep`)**: On tablet (`768px–1023px`), Stage 1 (`originRect` → `heroRect`) uses `quinticStep` (`flyDurationMs: 1560`, `flyStretch: 0.08`, `flyLift: 0.038`) so the larger card launches from rest without an initial snap, while closing remains capped at `Math.min(flyDurationMs, 1120) * 0.68`.
3. **Symmetric Line-Wise Reveal & Reverse-Stagger Exit**:
   - **Mobile (`< 640px`)**: `640ms` (`40ms..295ms`) `blur-[4px]` → `blur-0` entrance; `560ms` (`50ms` bottom-to-top reverse stagger) `cubic-bezier(0.4, 0, 0.2, 1)` `blur-[6px]` upward tuck (`-translate-y-10` container) with `TEXT_TUCK_MS = 680`.
   - **Tablet (`640px–1023px`)**: `sm:duration-[740ms]` (`sm:duration-[700ms]` container) calm fade-in matched to the `1560ms` tablet card glide, paired with `sm:max-w-[min(740px,calc(45svh*16/9))]` framing, `md:` typography scale (`md:text-[2.15rem]` title, `md:text-base` body), and `sm:-translate-y-14` / `sm:-translate-y-5` upward tuck on exit.
4. **Desktop Scale & Frosted Backdrop Glass**:
   - **Desktop (`>= 1024px`)**: Expanded split container (`lg:max-w-[min(92vw,1480px)] xl:max-w-[min(90vw,1600px)]`, `1.32fr : 1fr` grid) and proportional typography (`lg:text-[2.45rem] xl:text-[2.75rem]` title, `lg:text-base xl:text-[17px]` body).
   - **Backdrop Glass**: `bg-black/52 backdrop-blur-[20px] backdrop-saturate-180 backdrop-contrast-[1.06]` over `620ms`.
