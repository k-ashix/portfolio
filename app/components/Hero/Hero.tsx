import Image from "next/image";
import { PaperTexture } from "@/app/components/ui/PaperTexture";
import { HeroEntrance } from "./HeroEntrance";
import { heroTargets } from "./heroTargets";
import { ShadeSwitcher } from "./ShadeSwitcher";
import "./Hero.css";

// --- PUBLIC TYPES ---

export interface HeroProps {
  name?: string;
  subtitle?: string;
  className?: string;
}

// --- PUBLIC TYPES (END) ---

const HERO_NAME_CLASSES =
  // leading-[0.78] tightens box to text baseline for mask alignment; tracking controls letter spacing
  "hero-name col-start-1 row-start-1 m-0 select-none whitespace-nowrap text-center font-black uppercase leading-[0.78] tracking-[-0.03em]";

const SHADE_PROMPT_ID = "hero-shade-prompt";

export function Hero({
  name = "ASHISH KUMAR",
  subtitle = "Choose a Shade",
  className,
}: HeroProps) {
  return (
    <HeroEntrance
      className={`hero-root relative isolate z-10 flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden px-5 py-10 sm:px-8 ${className ?? ""}`}
    >
      <PaperTexture />

      <div className="relative z-10 flex w-full max-w-[1120px] flex-col items-center gap-7 sm:gap-10">
        {/* 3-layer stack: solid text (z-10) -> primary portrait (z-20) -> stroke-only text (z-30) */}
        <div className="hero-stage relative isolate grid w-full place-items-end justify-items-center">
          <h1
            {...heroTargets.name}
            className={`${HERO_NAME_CLASSES} hero-name-solid z-10`}
          >
            {name}
          </h1>

          {/* Mask container (.hero-portrait-feather): stays fixed; overflow-hidden clips inner <img> nudges */}
          <div
            {...heroTargets.portrait}
            className="hero-portrait-wrap hero-portrait-feather pointer-events-none relative col-start-1 row-start-1 z-20 flex items-end justify-center overflow-hidden"
          >
            <Image
              src="/ashix.png"
              alt={name}
              width={560} // Intrinsic Next/Image px only; rendered box size is .hero-portrait-wrap in Hero.css
              height={560} // Keep 1:1 to match /ashix.png aspect ratio
              priority
              fetchPriority="high"
              // Change translate-x-0 / translate-y-21 / scale-115 to move or zoom image inside the stationary mask
              className="block h-auto max-h-[74dvh] w-full translate-x-0 translate-y-21 scale-115 object-contain object-bottom"
            />
          </div>

          <span
            {...heroTargets.name}
            aria-hidden="true"
            className={`${HERO_NAME_CLASSES} hero-name-stroke pointer-events-none z-30`}
          >
            {name}
          </span>
        </div>

        <div
          {...heroTargets.controls}
          className="relative z-20 flex flex-col items-center gap-3"
        >
          <p
            id={SHADE_PROMPT_ID}
            className="hero-prompt m-0 text-xs font-normal tracking-[0.04em] sm:text-sm"
          >
            {subtitle}
          </p>

          <ShadeSwitcher labelledBy={SHADE_PROMPT_ID} />
        </div>
      </div>
    </HeroEntrance>
  );
}
