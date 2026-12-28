import type { Metadata } from "next";
import { AboutPage } from "@/app/components/AboutPage";
import { SITE_SEO } from "@/app/lib/site-seo";

export const metadata: Metadata = {
  title: `About — ${SITE_SEO.brand}`,
  description:
    "Background, working principles, capabilities, and selected work of Ashish Kumar — AI-Assisted Design & Engineering (FDD | FDE).",
};

export default function AboutRoutePage() {
  return <AboutPage />;
}
