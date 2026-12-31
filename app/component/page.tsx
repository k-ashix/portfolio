import type { Metadata } from "next";
import { ComponentPage } from "@/app/components/ComponentPage";

export const metadata: Metadata = {
  title: "Component",
  description: "Interactive UI and 3D component showcase by Ashish Kumar.",
};

export default function ComponentRoutePage() {
  return <ComponentPage />;
}
