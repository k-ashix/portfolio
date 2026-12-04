import { MediaFrame } from "@/app/components/MediaFrame";
import { MeshSimulation } from "@/app/components/MeshSimulation";
import type { AboutMedia } from "./aboutData";

interface AboutMediaFrameProps {
  media?: AboutMedia;
}

export function AboutMediaFrame({ media }: AboutMediaFrameProps) {
  return (
    <MediaFrame
      src={media?.src}
      alt={media?.alt}
      sizes="(min-width: 1024px) 38vw, 90vw"
      fallback={<MeshSimulation />}
    />
  );
}
