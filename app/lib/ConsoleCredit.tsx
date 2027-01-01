"use client";

import { useEffect } from "react";
import { getSiteUrl } from "@/app/lib/site-seo";

declare global {
  interface Window {
    __ashixConsoleCreditLogged?: boolean;
  }
}

const LEFT_BADGE_STYLE =
  "background:#fa3600;color:#f5f5f0;padding:6px 12px;font-family:monospace;font-size:12px;font-weight:500;";
const RIGHT_BADGE_STYLE =
  "background:#000000;color:#f5f5f0;padding:6px 12px;font-family:monospace;font-size:12px;font-weight:400;";

/**
 * Logs a one-time styled portfolio signature in browser DevTools Console.
 * Uses `NEXT_PUBLIC_SITE_URL` for the link line when configured.
 */
export function ConsoleCredit() {
  useEffect(() => {
    if (typeof window === "undefined" || window.__ashixConsoleCreditLogged) {
      return;
    }
    window.__ashixConsoleCreditLogged = true;

    console.log(
      "%ccreated by ashix%cAI-assisted design & engineering",
      LEFT_BADGE_STYLE,
      RIGHT_BADGE_STYLE
    );

    // TODO: Set NEXT_PUBLIC_SITE_URL once the production domain is live.
    const siteUrl = getSiteUrl();
    if (siteUrl) {
      console.log(siteUrl);
    }
  }, []);

  return null;
}
