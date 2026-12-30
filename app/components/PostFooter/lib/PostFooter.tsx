"use client";

import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { onElementProximityOrIntent } from "@/app/lib/idle-preload";

// --- PUBLIC TYPES ---

export interface PostFooterProps {
  label?: string;
  className?: string;
}

// --- PUBLIC TYPES (END) ---

const LazyPostFooterClient = lazy(() =>
  import("./PostFooterClient").then((mod) => ({
    default: mod.PostFooterClient,
  }))
);

export function PostFooter({ label = "ASHIX", className }: PostFooterProps) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const [shouldMount, setShouldMount] = useState(false);

  useEffect(() => {
    const anchor = anchorRef.current;
    if (!anchor || shouldMount) return;
    return onElementProximityOrIntent(
      anchor,
      "800px 0px",
      () => {
        setShouldMount(true);
      },
      { mode: "proximity" }
    );
  }, [shouldMount]);

  if (!shouldMount) {
    return <div ref={anchorRef} className="h-0 w-full" aria-hidden="true" />;
  }

  return (
    <Suspense fallback={null}>
      <LazyPostFooterClient label={label} className={className} />
    </Suspense>
  );
}
