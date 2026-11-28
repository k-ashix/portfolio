import Image from "next/image";
import { HeroEntrance } from "@/app/components/Hero/HeroEntrance";
import { ShadeSwitcher } from "@/app/components/Hero/ShadeSwitcher";
import "@/app/components/Hero/Hero.css";

// --- PUBLIC TYPES ---

export interface HeroProps {
  name?: string;
  subtitle?: string;
  className?: string;
}

// --- PUBLIC TYPES (END) ---

const HERO_NAME_CLASSES =
  "hero-name col-start-1 row-start-1 m-0 select-none whitespace-nowrap text-center font-black uppercase leading-[0.78] tracking-[-0.03em]";

const SHADE_PROMPT_ID = "hero-shade-prompt";

export function Hero({
  name = "ASHISH KUMAR",
  subtitle = "Choose a Shade",
  className,
}: HeroProps) {
  return (
    <HeroEntrance
      className={`hero-root relative isolate flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden px-5 py-10 sm:px-8 ${className ?? ""}`}
    >
      <div
        className="paper-texture pointer-events-none absolute inset-0 z-0"
        aria-hidden="true"
      />

      <div className="relative z-10 flex w-full max-w-[1120px] flex-col items-center gap-7 sm:gap-10">
        {/* 3-layer stack: solid text (z-10) -> primary portrait (z-20) -> stroke-only text (z-30) */}
        <div className="hero-stage relative isolate grid w-full place-items-end justify-items-center">
          <h1
            data-hero-name
            className={`${HERO_NAME_CLASSES} hero-name-solid z-10`}
          >
            {name}
          </h1>

          <div
            data-hero-portrait
            className="hero-portrait-wrap hero-portrait-feather pointer-events-none relative col-start-1 row-start-1 z-20 flex aspect-[420/520] items-end justify-center"
          >
            <Image
              src="/ashix.png"
              alt={name}
              width={420}
              height={520}
              priority
              fetchPriority="high"
              className="block h-auto max-h-[64dvh] w-full object-contain object-bottom"
            />
          </div>

          <span
            data-hero-name
            aria-hidden="true"
            className={`${HERO_NAME_CLASSES} hero-name-stroke pointer-events-none z-30`}
          >
            {name}
          </span>
        </div>

        <div
          data-hero-controls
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
