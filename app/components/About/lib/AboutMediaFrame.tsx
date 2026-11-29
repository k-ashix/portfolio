import Image from "next/image";
import { MeshSimulation } from "@/app/components/MeshSimulation";
import type { AboutMedia } from "./aboutData";

interface AboutMediaFrameProps {
  media?: AboutMedia;
}

export function AboutMediaFrame({ media }: AboutMediaFrameProps) {
  if (media) {
    return (
      <div className="about-media-surface relative aspect-[4/3] w-full overflow-hidden">
        <Image
          src={media.src}
          alt={media.alt}
          fill
          sizes="(min-width: 1024px) 38vw, 90vw"
          className="object-cover"
        />
      </div>
    );
  }

  return (
    <div className="w-full">
      <MeshSimulation />
    </div>
  );
}
