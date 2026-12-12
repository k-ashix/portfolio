import type { Metadata } from "next";
import type { ReactNode } from "react";
import { fontVariables } from "@/app/fonts";
import { ThemeProvider, ThemeScript } from "@/app/context";
import { PageLoader } from "@/app/components/PageLoader";
import { Navbar } from "@/app/components/Navbar";
import { SmoothScroll } from "@/app/components/ui/SmoothScroll";
import "@/app/globals.css";

export const metadata: Metadata = {
  title: "Ashish | FDD | FDE",
  description: "Portfolio of Ashish — FDD | FDE",
};

export default function RootLayout({ children }: { children: ReactNode }) {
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
        <ThemeProvider defaultTheme="dark">
          <PageLoader>
            <SmoothScroll>
              <Navbar />
              {children}
            </SmoothScroll>
          </PageLoader>
        </ThemeProvider>
      </body>
    </html>
  );
}
