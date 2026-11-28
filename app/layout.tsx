import type { Metadata } from "next";
import type { ReactNode } from "react";
import { jost } from "@/app/fonts";
import { ThemeProvider } from "@/app/context";
import "@/app/globals.css";

export const metadata: Metadata = {
  title: "Ashish Kumar — Portfolio",
  description: "Portfolio of Ashish Kumar",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${jost.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider defaultTheme="dark">{children}</ThemeProvider>
      </body>
    </html>
  );
}
