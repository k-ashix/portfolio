import localFont from "next/font/local";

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
