"use client";

import dynamic from "next/dynamic";

const LazyNotFound = dynamic(
  () => import("@/app/components/NotFound").then((mod) => mod.NotFound),
  { ssr: false }
);

export function NotFoundClient() {
  return <LazyNotFound />;
}
