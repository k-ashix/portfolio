# Public APIs

## `@/app/context` (`app/context/index.ts`)

- `ThemeShade`: `"dark" | "light"`
- `ThemeContextValue`: `{ theme: ThemeShade; setTheme: (shade: ThemeShade) => void }`
- `ThemeProvider`: Client provider component wrapping the application root.
- `ThemeScript`: Server-renderable inline `<script>` component placed in `<head>` to apply the stored `ThemeShade` before first paint.
- `ThemeScriptProps`: `{ defaultTheme?: ThemeShade }`
- `ThemeRevealMode`: `"circle" | "pixel"`
- `ThemeRevealDirection`: `"ltr" | "rtl"`
- `preloadHeroPixelMask(direction?)`: Lazily loads and decodes the fine square-grid `48×24` Hero sprites (`/pixel-mask-hero.svg` for `"ltr"`, `/pixel-mask-hero-rtl.svg` for `"rtl"`, or both when omitted).
- `revealTheme(apply, origin, mode?, direction?)`: Page-wide View Transition theme reveal (default `"circle"` over `560ms` with `cubic-bezier(0.4, 0, 0.2, 1)` expanding from the clicked element center; `"pixel"` over `920ms` stepping the 20-frame `48×24` Hero sprite — left-to-right for `The Dark`, right-to-left for `The Light` — behind the isolated `hero-foreground` layer with a calm `640ms` opacity/blur crossfade and `fill: "both"`). Falls back to immediate `apply()` when unsupported, reduced motion is active, or `origin` is null/disconnected.
- `useTheme()`: Hook returning `ThemeContextValue` (throws if used outside `ThemeProvider`).

## `@/app/components/About` (`app/components/About/index.ts`)

- `About`: Section below `Hero` presenting Ashish Kumar's `MeshSimulation` stage, scroll-revealed headline, subtle `"More about me →"` link to `/about`, and `ContributionsStrip` (`Edu Babu` → `#edu-babu`, `Blend X` → `#blend-x`, `Be Note` → `#be-note`, `Open-Source` → `#windhawk`, three blank upcoming slots revealing `"Soon"` while hovered/focused, and `Portfolio` cross-fading to `"Already here"` on click only, resetting on leave/blur).
- Public types: `AboutProps`, `AboutCopy`, `AboutMedia`, `ContributionItem` (`behavior?: "upcoming" | "self"`, `revealLabel?: string`, `feedbackLabel?: string`).

## `@/app/components/AboutPage` (`app/components/AboutPage/index.ts`)

- `AboutPage`: Server-rendered dedicated `/about` page built inside `DraftingFrame` with `DraftingShadeToggle` and `DraftingHatchBand` (mounting `ProfileHeaderSection`, `TimeGreeting`, `CapabilitiesGrid`, `How I Work`, collapsible `EducationRow`, `Experience`, collapsible `ProjectRow`, and `ColophonSection`), paired with `<Footer showSlots={false} showBackToHome />` and the shared drafting-rail `Navbar`.
- `ABOUT_PAGE_DATA`: Default typed content data derived from `SITE_SEO` and `SITE_PROJECTS` (with optional `highlights` and `inlineLinks` on `AboutProjectEntry`; placeholder `principles` and greeting intro marked with `TODO`).
- Public types: `AboutPageProps`, `AboutPageData`, `AboutInlineLink`, `AboutPrinciple`, `AboutEducationDetail`, `AboutEducationEntry`, `AboutExperienceEntry`, `AboutProjectEntry` (optional `highlights`, `inlineLinks`).

## `@/app/components/BrandMark` (`app/components/BrandMark/index.ts`)

- `AshixSignature`: Interactive hand-drawn cursive `"Ashix"` signature button (replays ink animation on click).
- `AshixSignatureMark`: Static, non-interactive `"Ashix"` signature SVG mark for safe use inside links (e.g. compact `/about` `Navbar`).

## `@/app/components/Button` (`app/components/Button/index.ts`)

- `PixelButton`: Bordered pixel-fill CTA button with directional reveal animation.
- `usePixelFill`: Hook driving pointer-tracked pixel-fill sweep on any interactive host element.
- Public types: `PixelButtonProps`.

## `@/app/components/ComponentPage` (`app/components/ComponentPage/index.ts`)

- `ComponentPage`: Dedicated `/component` route framed inside `DraftingFrame` with `ComponentCommandBar`, full-bleed hairline bands and reserved gap bands, `Pixel-perfect, uniquely crafted.` heading (`--theme-reveal-heat` punctuation), sharp `0px` 2×2 feature grid, `ComponentCatalogSection` (unified `custom` / `registry` / `npm` schema, `ComponentInstallBar` with dynamic monochrome `pnpm`/`yarn`/`npm`/`bun` icons + muted `@ashix/` prefix + bold dynamic `selectedSlug`, live item count, `list`/`grid` toggle, and preview stage), and `<Footer showSlots={false} showBackToHome />`.

## `@/app/components/DraftingFrame` (`app/components/DraftingFrame/index.ts`)

- `DraftingFrame`: Shared blueprint route frame rendering light-mode-only `PaperTexture`, sheet-enter motion, and `--drafting-rail-*` layout tokens across `/about` and `/component`.
- `DraftingShadeToggle`: Shared route-aligned `ShadeToggleButton` synced with the centered drafting-rail `Navbar`.
- `DraftingRail`, `DraftingBand`, `DraftingHeadingBand`, `DraftingHatchBand`: Shared vertical rail, full-bleed horizontal rule band, heading divider band, and diagonal hatched separator primitives.
- Public types: `DraftingFrameProps`, `DraftingRailProps`, `DraftingBandProps`, `DraftingHeadingBandProps`, `DraftingHatchBandProps`.

## `@/app/components/CoverSheet` (`app/components/CoverSheet/index.ts`)

- `CoverSheet`: Full-viewport lateral sheet with scoped `Lenis` scrolling, `inert` background containment with focus restoration, boundary overscroll transitions, and automatic `CoverSheetRail` chapter navigation when 2+ sections specify `navLabel`.
- `CoverSheetRail`: Reusable desktop (`lg:`+) right-margin dot/label proximity chapter jump and progress rail.
- `ShadeToggleButton`: Reusable interruptible Sun/Moon theme toggle button (fixed-box stacked SVGs, zero flash or width shift).
- Public types: `CoverSheetDirection`, `CoverSheetMedia`, `CoverSheetProps`, `CoverSheetSection`, `CoverSheetRailItem`, `CoverSheetRailProps`.

## `@/app/components/Engineering` (`app/components/Engineering/index.ts`)

- `Engineering`, `DEFAULT_ENGINEERING_TITLE`, `DEFAULT_ENGINEERING_EYEBROW`: Section presenting the intro sheet and stacked project sheets (`ENGINEERING_PROJECTS`).
- `WORK_QUERY_PARAM`, `OPEN_WORK_SHEET_EVENT`, `dispatchOpenWorkSheet`: Shared query param (`?work=<id>`) and client event contract for opening a project's `CoverSheet` from navigation surfaces.
- Public types: `EngineeringProps`, `EngineeringMedia`, `EngineeringProject`, `EngineeringProjectMedia`, `EngineeringProjectCta`.

## `@/app/components/Footer` (`app/components/Footer/index.ts`)

- `Footer`: Main closing footer band (`FooterCore`) with optional interactive project slots (`showSlots?: boolean`, default `true`), CTA, `Explore` and `Connect` columns, monogram, copyright, optional `showBackToHome?: boolean` (`"← Back to home"` beside `↑`), and back-to-top control.
- Public types: `FooterProject`, `FooterProps`.

## `@/app/components/Hero` (`app/components/Hero/index.ts`)

- `Hero`: Server-renderable Hero section with 3-layer masked `ASHISH KUMAR` display title, `/ashix.dark.webp` & `/ashix.light.webp` portraits (`preload`, `fetchPriority="high"`, and responsive `sizes` on the active Shade portrait; inactive variant deferred until `.hero-root` pointer/focus intent or `4.5s` timer), background-only grain texture, `HoverField`, and internal client seams for `HeroEntrance` (GSAP) and `ShadeSwitcher` (fill-only `The Dark` / `The Light` switcher).
- `HeroProps`: `{ name?: string; subtitle?: string; className?: string }`

## `@/app/components/LiquidText` (`app/components/LiquidText/index.ts`)

- `LiquidText`, `useLiquidText`, `useLiquidClickReveal`, `LIQUID`, `LIQUID_SIZES`, `LIQUID_TONES`, `LIQUID_VARIANTS`, `LIQUID_VARIANT_NAMES`: Scroll-driven focus-pull text reveal and variant tokens.
- Public types: `LiquidTextProps`, `LiquidSize`, `LiquidTone`, `LiquidVariant`, `LiquidVariantSpec`, `LiquidEngine`, `LiquidEngineOptions`, `LiquidReveal`, `LiquidRange`.

## `@/app/components/MediaFrame` (`app/components/MediaFrame/index.ts`)

- `MediaFrame`: Sharp-cornered (`0px`) media container supporting `fit="cover" | "natural"`, `corners="sharp" | "natural"`, `position="center" | "shift-right" | "trim-top"`, `fallback`, and opt-in `seam` prop (currently enabled on `Engineering` and `CoverSheet` only).
- `MediaFrameProps`, `MediaFrameFit`, `MediaFrameCorners`, `MediaFramePosition`: Component prop and sizing/corner/framing option types.

## `@/app/components/MeshSimulation` (`app/components/MeshSimulation/index.ts`)

- `MeshSimulation`: Interactive 3D Three.js particle simulation cycling through 3 formations when visible in the viewport.
- Public types: `MeshSimulationProps`, `MeshSignalId`.

## `@/app/components/Navbar` (`app/components/Navbar/index.ts`)

- `Navbar`: Fixed hairline-grid desktop and mobile navigation bar with auto-hide on downward scroll.

## `@/app/components/PageLoader` (`app/components/PageLoader.tsx`)

- `PageLoader`, `useLoader`: Full-viewport split-curtain page loader and readiness context (`LoaderPhase`, `LoaderContextValue`, `PageLoaderProps`).

## `@/app/components/PostFooter` (`app/components/PostFooter/index.ts`)

- `PostFooter`: Hidden-by-default `ASHIX` wordmark plate revealed on bottom overscroll with `PointerInk`.
- Public types: `PostFooterProps`.

## `@/app/components/NotFound` (`app/components/NotFound/index.ts`)

- `NotFound`: Full-viewport global 404 typographic sequence presenting the same 51 match-cut / jump-cut plates in both Light (`paper`) and Dark (`ink`) themes matched to the active `data-theme`, with sequenced arc transitions, swipe/scroll frame browsing, live hairline progress rail, double-tap/double-click home navigation, reduced-motion single-plate fallback, safe-area insets, and automatic `data-navbar-suppress="not-found"` lifecycle management. Mounted by both `app/global-not-found.tsx` (unmatched routes globally) and `app/not-found.tsx` (programmatic `notFound()`).
- `TOTAL_NOT_FOUND_PLATES`: Total number of plates in each theme's 404 sequence (`51`).
- Public types: `NotFoundProps`, `NotFoundAlign`, `NotFoundField`, `NotFoundFormName`, `NotFoundPlate`, `NotFoundSequenceItem`.

## `@/app/components/SheetStack` (`app/components/SheetStack/index.ts`)

- `SheetStack`: Scroll-driven sticky sheet stack container with desktop depth dimming.
- Public types: `SheetStackProps`, `SheetItem`.

## `@/app/components/SwitchView` (`app/components/SwitchView/index.ts`)

- `SwitchView`: Two-option view mode switcher (`grid` and `sheet` via `lucide-react` filled `LayoutGridCircles` and filled `GalleryVerticalEnd`) with a gliding surface pill indicator and fill-only `:focus-visible`.
- Public types: `SwitchViewMode`, `SwitchViewProps`.

## `@/app/components/TextReveal` (`app/components/TextReveal/index.ts`)

- `TextReveal`: Scroll-scrubbed or mount-driven `SplitText` color-wave reveal component (used inside `TitleBand`).
- Public types: `TextRevealElement`, `TextRevealProps`, `TextRevealSplitBy`, `TextRevealTrigger`.

## `@/app/components/TitleBand` (`app/components/TitleBand/index.ts`)

- `TitleBand`: Full-width surface strip displaying a centered `TextReveal` section heading.
- Public types: `TitleBandProps`.

## `@/app/components/Tooltip` (`app/components/Tooltip/index.ts`)

- `Tooltip`: Fill-only viewport-clamped hover/focus/touch-toggle tooltip wrapper (`open?: boolean`, `align?: TooltipAlign`, `touchToggle?: boolean`, `describe?: boolean`).
- Public types: `TooltipAlign`, `TooltipPlacement`, `TooltipProps`.

## `@/app/components/ui` (`HoverField.tsx`, `PaperTexture.tsx`, `SmoothScroll.tsx`)

- `HoverField`: Client background layer rendering a theme-reactive hairline grid and cursor-reactive dot field (`--theme-field-dot-active` / `--theme-field-dot-rest` dots, `--theme-field-line` / `--theme-field-mark` hairlines) that updates in place on `data-theme` Shade switches.
- `PaperTexture`: Full-bleed SVG noise overlay driven by `--theme-texture-opacity`.
- `SmoothScroll`, `useSmoothScroll`: Lenis smooth-scroll provider synced to `gsap.ticker` (`scrollTo(target, { offset?, duration?, immediate?, easing? })`).
- `HoverFieldProps`, `HoverFieldOptions`, `DotsOptions`, `GridEdge`, `BottomEdge`: Component and configuration option types.

## `@/app/components/SphereShowcase` (`app/components/SphereShowcase/index.ts` & `section.ts`)

- `SphereShowcase`: Scroll-driven 3D headset -> Fibonacci slide sphere -> statement reveal section with raycasted panel click-to-open card story overlay (`@/app/components/SphereShowcase/section` exposes only `SphereShowcase` and types for lightweight page imports).
- `SphareShowcaseStage` & `SphareShowcaseCard`: Shared WebGL2 ribbon-wave stage provider and card overlay with emerge-from-behind-card story reveal and tuck-before-close choreography.
- `createSphereEngine`: Imperative Three.js sphere engine handle (`setProgress`, `setReducedMotion`, `setPaused`, `updateSlides`, `updateConfig`, `resize`, `destroy`).
- `SPHERE_DEFAULT_CONFIG`, `SSOT_SLIDES`: Default configuration and future-ready slide + story skeleton manifest.
- Public types: `CanvasMode`, `SphereEngineHandle`, `SphereFonts`, `SpherePalette`, `SpherePanelClickPayload`, `SphereShowcaseConfig`, `SphereShowcaseCopy`, `SphereShowcaseProps`, `SphereSlideItem`, `SphereStoryImage`, `DomRectLike`, `SphareRibbonConfig`, `SphareScrollSource`, `SphareLenisLike`, `SphareCustomScrollSource`, `SphareShowcaseCardProps`, `SphareShowcaseStageProps`.

## `@/app/components/BrandMark` (`app/components/BrandMark/index.ts`)

- `AshixSignature`: Scroll-drawn cursive `Ashix` SVG signature with a two-beat ink reveal (letterform body followed by sweeping crossbar flourish), click-to-replay, fill-only `:focus-visible`, and reduced-motion fade fallback. (`TechnicalPen` and `AshixLogotype` removed — `PostFooter` owns the full `ASHIX` wordmark.)

## `@/app/lib/feature-flags` (`app/lib/feature-flags.ts`)

- `FEATURE_FLAGS`: Typed runtime map backed directly by `app/lib/feature-flags.manifest.json` (validated by `app/lib/feature-flags.schema.json`).
- `FEATURE_FLAG_IDS`: Readonly list of declared `FeatureFlagId` keys (currently `"component"`, `"journal"`).
- `isFeatureEnabled(flag)`: Returns whether a flag is enabled (`manifest.flags[flag].production` strictly in production builds; `development` with optional `NEXT_PUBLIC_FEATURE_<FLAG>` override outside production).
- `getDisabledProductionRoutes()`: Returns routes whose flag has `production: false`, matching the `X-Robots-Tag: noindex, nofollow` headers emitted by `next.config.ts`.
- Public types: `FeatureFlagId`, `FeatureFlagConfig`, `FeatureFlagSurface`.
