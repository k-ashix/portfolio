import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";
import {
  criticalHomeFontVariables,
  deferredHomeFontVariables,
  instrumentSerif,
  inter,
} from "@/app/fonts";
import { ThemeProvider, ThemeScript } from "@/app/context";
import { LoaderScript } from "@/app/lib/loader-script";
import { ConsoleCredit } from "@/app/lib/ConsoleCredit";
import { PageLoader } from "@/app/components/PageLoader";
import { Navbar } from "@/app/components/Navbar";
import { SmoothScroll } from "@/app/components/ui/SmoothScroll";
import { SITE_SEO, getSiteUrl } from "@/app/lib/site-seo";
import "@/app/globals.css";

const DEFERRED_ALL_TOKENS = JSON.stringify(
  deferredHomeFontVariables.split(/\s+/).filter(Boolean)
);
const DEFERRED_CONTACT_TOKENS = JSON.stringify([instrumentSerif.variable]);
const DEFERRED_SHOWCASE_TOKENS = JSON.stringify([
  instrumentSerif.variable,
  inter.variable,
]);
const DEFERRED_FONT_HEAD_SCRIPT = `try{var h=location.hash,c=document.documentElement.classList;if(h.length>0&&h!=="#contact"&&h!=="#showcase"){${DEFERRED_ALL_TOKENS}.forEach(function(t){c.add(t);});}else if(h==="#contact"){${DEFERRED_CONTACT_TOKENS}.forEach(function(t){c.add(t);});}else if(h==="#showcase"){${DEFERRED_SHOWCASE_TOKENS}.forEach(function(t){c.add(t);});}}catch(e){}`;

const siteUrl = getSiteUrl();

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f5f0" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export const metadata: Metadata = {
  // TODO: Set NEXT_PUBLIC_SITE_URL once production domain is live to populate metadataBase and canonical URL.
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  title: {
    default: SITE_SEO.fullTitle,
    template: `%s | ${SITE_SEO.brand}`,
  },
  description: SITE_SEO.description,
  keywords: [...SITE_SEO.keywords],
  authors: [{ name: SITE_SEO.name, url: "https://github.com/k-ashix" }],
  creator: SITE_SEO.name,
  ...(siteUrl ? { alternates: { canonical: "/" } } : {}),
  // Favicon and vector brand mark are served from `app/favicon.ico` and `app/icon.svg`.
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: SITE_SEO.brand,
    title: SITE_SEO.fullTitle,
    description: SITE_SEO.description,
    ...(siteUrl ? { url: siteUrl } : {}),
    // TODO: Add 1200x630 opengraph-image asset (`app/opengraph-image.tsx` or static PNG) when ready.
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_SEO.fullTitle,
    description: SITE_SEO.description,
    creator: "@k_ashix",
    // TODO: Add Twitter share image alongside opengraph-image when ready.
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${criticalHomeFontVariables} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="dark light" />
        <ThemeScript defaultTheme="dark" />
        <LoaderScript />
        <script
          dangerouslySetInnerHTML={{ __html: DEFERRED_FONT_HEAD_SCRIPT }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <ConsoleCredit />
        <ThemeProvider defaultTheme="dark">
          <PageLoader>
            <SmoothScroll>
              <Suspense fallback={null}>
                <Navbar />
              </Suspense>
              {children}
            </SmoothScroll>
          </PageLoader>
        </ThemeProvider>
      </body>
    </html>
  );
}
