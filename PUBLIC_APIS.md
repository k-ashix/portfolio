# Public APIs

## `@/app/context` (`app/context/index.ts`)
- `ThemeShade`: `"dark" | "light"`
- `ThemeContextValue`: `{ theme: ThemeShade; setTheme: (shade: ThemeShade) => void }`
- `ThemeProvider`: Client provider component wrapping the application root.
- `ThemeScript`: Server-renderable inline `<script>` component placed in `<head>` to apply the stored `ThemeShade` before first paint.
- `ThemeScriptProps`: `{ defaultTheme?: ThemeShade }`
- `useTheme()`: Hook returning `ThemeContextValue` (throws if used outside `ThemeProvider`).

## `@/app/components/Hero` (`app/components/Hero/index.ts`)
- `Hero`: Server-renderable Hero section with 3-layer masked `ASHISH KUMAR` display title, `/ashix.dark.png` & `/ashix.light.png` portraits (`fetchPriority="high"`), background-only grain texture, `HoverField`, and internal client seams for `HeroEntrance` (GSAP) and `ShadeSwitcher` (fill-only `The Dark` / `The Light` switcher).
- `HeroProps`: `{ name?: string; subtitle?: string; className?: string }`

## `@/app/components/MediaFrame` (`app/components/MediaFrame/index.ts`)
- `MediaFrame`: Sharp-cornered (`0px`) media container supporting `fit="cover" | "natural"`, `corners="sharp" | "natural"`, `fallback`, and opt-in `seam` prop (currently enabled on `Engineering` and `CoverSheet` only).
- `MediaFrameProps`, `MediaFrameFit`, `MediaFrameCorners`: Component prop and sizing/corner option types.

## `@/app/components/ui/HoverField` (`app/components/ui/HoverField.tsx`)
- `HoverField`: Client background layer rendering a theme-reactive hairline grid and cursor-reactive dot field (`--color-loader-accent` dots, `--theme-field-line` / `--theme-field-mark` hairlines) that automatically updates on `data-theme` Shade switches and viewport breakpoints.
- `HoverFieldProps`, `HoverFieldOptions`, `DotsOptions`, `GridEdge`, `BottomEdge`: Component and configuration option types.

## `@/app/components/SphereShowcase` (`app/components/SphereShowcase/index.ts`)
- `SphereShowcase`: Scroll-driven 3D headset -> Fibonacci slide sphere -> statement reveal section with raycasted panel click-to-open card story overlay.
- `SphareShowcaseStage` & `SphareShowcaseCard`: Shared WebGL2 ribbon-wave stage provider and card overlay with emerge-from-behind-card story reveal and tuck-before-close choreography.
- `createSphereEngine`: Imperative Three.js sphere engine handle (`setProgress`, `setReducedMotion`, `setPaused`, `updateSlides`, `updateConfig`, `resize`, `destroy`).
- `SPHERE_DEFAULT_CONFIG`, `SSOT_SLIDES`: Default configuration and future-ready slide + story skeleton manifest.
- Public types: `CanvasMode`, `SphereEngineHandle`, `SphereFonts`, `SpherePalette`, `SpherePanelClickPayload`, `SphereShowcaseConfig`, `SphereShowcaseCopy`, `SphereShowcaseProps`, `SphereSlideItem`, `SphereStoryImage`, `DomRectLike`, `SphareRibbonConfig`, `SphareScrollSource`, `SphareLenisLike`, `SphareCustomScrollSource`, `SphareShowcaseCardProps`, `SphareShowcaseStageProps`.
