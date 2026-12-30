import localFont from "next/font/local";
import { Instrument_Serif, Inter, JetBrains_Mono } from "next/font/google";

// Preload only the Hero display face so initial HTML avoids preloading all weights.
export const jostHero = localFont({
  src: [
    {
      path: "../public/assets/fonts/jost/Jost-900-Black.woff2",
      weight: "900",
      style: "normal",
    },
  ],
  variable: "--font-jost-hero",
  display: "swap",
  preload: true,
  adjustFontFallback: "Arial",
});

export const jost = localFont({
  src: [
    {
      path: "../public/assets/fonts/jost/Jost-400-Book.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../public/assets/fonts/jost/Jost-500-Medium.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../public/assets/fonts/jost/Jost-600-Semi.woff2",
      weight: "600",
      style: "normal",
    },
  ],
  variable: "--font-jost",
  display: "swap",
  preload: false,
  adjustFontFallback: "Arial",
});

export const jostBold = localFont({
  src: [
    {
      path: "../public/assets/fonts/jost/Jost-700-Bold.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-jost-bold",
  display: "swap",
  preload: false,
  adjustFontFallback: "Arial",
});

export const jostHeavy = localFont({
  src: [
    {
      path: "../public/assets/fonts/jost/Jost-800-Heavy.woff2",
      weight: "800",
      style: "normal",
    },
  ],
  variable: "--font-jost-heavy",
  display: "swap",
  preload: false,
  adjustFontFallback: "Arial",
});

export const mdNichrome = localFont({
  src: [
    {
      path: "../public/assets/fonts/md-nichrome/MDNichromeTest-Dark.otf",
      weight: "400",
      style: "normal",
    },
  ],
  variable: "--font-title-reveal",
  display: "swap",
  preload: false,
  adjustFontFallback: "Arial",
});

export const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  preload: false,
  adjustFontFallback: true,
});

export const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
  preload: false,
  adjustFontFallback: true,
});

export const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
  preload: false,
  adjustFontFallback: true,
});

export const criticalHomeFontVariables = [
  jostHero.variable,
  jost.variable,
].join(" ");

export const deferredHomeFontVariables = [
  jostBold.variable,
  jostHeavy.variable,
  mdNichrome.variable,
  inter.variable,
  instrumentSerif.variable,
  jetbrainsMono.variable,
].join(" ");

export const aboutImmediateFontVariables = [
  jostBold.variable,
  jostHeavy.variable,
  inter.variable,
  jetbrainsMono.variable,
].join(" ");

export const mobileNavFontVariables = [
  inter.variable,
  jetbrainsMono.variable,
].join(" ");

export const fontVariables = [
  criticalHomeFontVariables,
  deferredHomeFontVariables,
].join(" ");
