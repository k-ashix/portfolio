import localFont from "next/font/local";
import {
  Caveat,
  Instrument_Serif,
  Inter,
  JetBrains_Mono,
} from "next/font/google";

export const jost = localFont({
  src: [
    {
      path: "../assets/fonts/jost/Jost-400-Book.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../assets/fonts/jost/Jost-500-Medium.ttf",
      weight: "500",
      style: "normal",
    },
    {
      path: "../assets/fonts/jost/Jost-600-Semi.ttf",
      weight: "600",
      style: "normal",
    },
    {
      path: "../assets/fonts/jost/Jost-700-Bold.ttf",
      weight: "700",
      style: "normal",
    },
    {
      path: "../assets/fonts/jost/Jost-800-Heavy.ttf",
      weight: "800",
      style: "normal",
    },
    {
      path: "../assets/fonts/jost/Jost-900-Black.ttf",
      weight: "900",
      style: "normal",
    },
  ],
  variable: "--font-jost",
  display: "swap",
});

export const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});

export const caveat = Caveat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-caveat",
  display: "swap",
});

export const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const fontVariables = [
  jost.variable,
  inter.variable,
  instrumentSerif.variable,
  caveat.variable,
  jetbrainsMono.variable,
].join(" ");
