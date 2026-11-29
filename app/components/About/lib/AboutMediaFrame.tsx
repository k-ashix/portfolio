import Image from "next/image";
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
    <div
      aria-label="Media asset placeholder"
      className="about-media-surface flex aspect-[4/3] w-full items-center justify-center p-6 text-center"
    >
      <span className="text-xs font-medium uppercase tracking-[0.14em] opacity-65">
        Visual Asset
      </span>
    </div>
  );
}
