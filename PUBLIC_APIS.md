# Public APIs

## `@/app/context` (`app/context/index.ts`)
- `ThemeShade`: `"dark" | "light"`
- `ThemeContextValue`: `{ theme: ThemeShade; setTheme: (shade: ThemeShade) => void; toggleTheme: () => void }`
- `ThemeProvider`: Client provider component wrapping the application root.
- `useTheme()`: Hook returning `ThemeContextValue` (throws if used outside `ThemeProvider`).

## `@/app/components/Hero` (`app/components/Hero/index.ts`)
- `Hero`: Client component rendering the full-viewport Hero section with 3-layer masked `ASHISH KUMAR` display title, `public/ashix.png` portrait, background-only grain texture, and fill-only `The Dark` / `The Light` shade switcher.
- `HeroProps`: `{ name?: string; subtitle?: string; className?: string }`
