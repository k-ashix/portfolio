# Public APIs

## `@/app/context` (`app/context/index.ts`)
- `ThemeShade`: `"dark" | "light"`
- `ThemeContextValue`: `{ theme: ThemeShade; setTheme: (shade: ThemeShade) => void }`
- `ThemeProvider`: Client provider component wrapping the application root.
- `ThemeScript`: Server-renderable inline `<script>` component placed in `<head>` to apply the stored `ThemeShade` before first paint.
- `ThemeScriptProps`: `{ defaultTheme?: ThemeShade }`
- `useTheme()`: Hook returning `ThemeContextValue` (throws if used outside `ThemeProvider`).

## `@/app/components/Hero` (`app/components/Hero/index.ts`)
- `Hero`: Server-renderable Hero section with 3-layer masked `ASHISH KUMAR` display title, `public/ashix.png` portrait (`fetchPriority="high"`), background-only grain texture, and internal client seams for `HeroEntrance` (GSAP) and `ShadeSwitcher` (fill-only `The Dark` / `The Light` switcher).
- `HeroProps`: `{ name?: string; subtitle?: string; className?: string }`
