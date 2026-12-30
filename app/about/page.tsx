import type { Metadata } from "next";
import { aboutImmediateFontVariables, instrumentSerif } from "@/app/fonts";
import { DeferredFonts } from "@/app/lib/DeferredFonts";
import { AboutPage } from "@/app/components/AboutPage";

export const metadata: Metadata = {
  title: "About",
  description:
    "Background, working principles, capabilities, and selected work of Ashish Kumar — AI-Assisted Design & Engineering (FDD | FDE).",
};

export default function AboutRoutePage() {
  return (
    <div className={`${aboutImmediateFontVariables} flex flex-1 flex-col`}>
      <AboutPage />
      <DeferredFonts classNames={instrumentSerif.variable} />
    </div>
  );
}
