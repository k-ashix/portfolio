import type { Metadata } from "next";
import { ComponentsPage } from "@/app/components/ComponentsPage";

export const metadata: Metadata = {
  title: "Components",
  description: "Interactive UI and 3D components by Ashish Kumar.",
};

export default function ComponentsRoutePage() {
  return <ComponentsPage />;
}
