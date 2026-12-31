import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ComponentPage } from "@/app/components/ComponentPage";
import { isFeatureEnabled } from "@/app/lib/feature-flags";

export function generateMetadata(): Metadata {
  if (!isFeatureEnabled("component")) {
    return {
      title: "Not Found",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: "Component",
    description: "Interactive UI and 3D component showcase by Ashish Kumar.",
  };
}

export default function ComponentRoutePage() {
  if (!isFeatureEnabled("component")) {
    notFound();
  }

  return <ComponentPage />;
}
