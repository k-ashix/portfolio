import type { Metadata } from "next";
import { NotFoundClient } from "@/app/_not-found-client";

export const metadata: Metadata = {
  title: "404 — Page Not Found",
  description:
    "This address does not resolve to a page. Return to the portfolio index.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function NotFoundPage() {
  return <NotFoundClient />;
}
