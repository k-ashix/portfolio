import type { Metadata } from "next";
import { fontVariables } from "@/app/fonts";
import { ThemeScript } from "@/app/context";
import { NotFound } from "@/app/components/NotFound";
import "@/app/globals.css";

export const metadata: Metadata = {
  title: "404 — Page Not Found",
  description:
    "This address does not resolve to a page. Return to the portfolio index.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function GlobalNotFound() {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${fontVariables} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="dark light" />
        <ThemeScript defaultTheme="dark" />
      </head>
      <body className="min-h-full flex flex-col">
        <NotFound />
      </body>
    </html>
  );
}
