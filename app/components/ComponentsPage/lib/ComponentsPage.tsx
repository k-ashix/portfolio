import { Footer } from "@/app/components/Footer";
import "./ComponentsPage.css";

export function ComponentsPage() {
  return (
    <div className="components-page flex min-h-svh flex-1 flex-col">
      <main
        aria-label="Components"
        className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col px-5 pt-28 pb-16 sm:px-8 md:px-10 md:pt-32 xl:max-w-[1400px]"
      >
        <h1 className="m-0 text-[clamp(1.75rem,3.5vw,3rem)] font-medium tracking-[-0.03em]">
          Components
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed opacity-60">
          Interactive UI and 3D components will live here.
        </p>
      </main>
      <Footer showSlots={false} showBackToHome />
    </div>
  );
}
