import {
  DraftingBand,
  DraftingFrame,
  DraftingHatchBand,
  DraftingHeadingBand,
  DraftingRail,
} from "@/app/components/DraftingFrame";
import { ComponentCommandBar } from "./ComponentCommandBar";
import { Footer } from "@/app/components/Footer";

export function ComponentPage() {
  return (
    <>
      <ComponentCommandBar />

      <DraftingFrame ariaLabel="Component" className="component-page">
        <DraftingBand ariaLabelledBy="component-heading">
          <DraftingHeadingBand>
            <DraftingRail className="px-4 py-3.5 sm:px-5">
              <h1 id="component-heading" className="drafting-heading m-0">
                Component
              </h1>
            </DraftingRail>
          </DraftingHeadingBand>

          <DraftingRail className="px-4 py-6 sm:px-5 sm:py-8">
            <p className="m-0 max-w-md text-sm leading-relaxed opacity-60">
              Interactive UI and 3D component showcase will live here.
            </p>
          </DraftingRail>
        </DraftingBand>

        <DraftingHatchBand />

        <DraftingBand className="flex flex-1 flex-col">
          <DraftingRail className="flex-1 px-4 py-12 sm:px-5 sm:py-16" />
        </DraftingBand>
      </DraftingFrame>

      <Footer showSlots={false} showBackToHome />
    </>
  );
}
