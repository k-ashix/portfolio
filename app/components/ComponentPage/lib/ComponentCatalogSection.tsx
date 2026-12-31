"use client";

import { useState } from "react";
import { LayoutGridIcon, ListIcon } from "lucide-react";
import { DraftingRail } from "@/app/components/DraftingFrame";
import {
  COMPONENT_CATALOG_ITEMS,
  type ComponentCatalogItem,
  type ComponentViewMode,
} from "./componentData";
import { ComponentInstallBar } from "./ComponentInstallBar";

function CatalogRow({
  item,
  isSelected,
  onSelect,
}: {
  item: ComponentCatalogItem;
  isSelected: boolean;
  onSelect: (slug: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(item.slug)}
      aria-pressed={isSelected}
      className="component-catalog-item"
    >
      <div className="component-catalog-item-meta">
        <span className="component-catalog-item-name">{item.name}</span>
        <span className="component-catalog-item-kind">{item.kind}</span>
      </div>
      <p className="component-catalog-item-desc">{item.description}</p>
    </button>
  );
}

/**
 * Interactive catalog coordinator owning package-manager install bar slug
 * syncing, `list` / `grid` view mode, and the component preview stage.
 */
export function ComponentCatalogSection() {
  const [viewMode, setViewMode] = useState<ComponentViewMode>("list");
  const [selectedSlug, setSelectedSlug] = useState<string | undefined>(
    COMPONENT_CATALOG_ITEMS[0]?.slug
  );

  const count = COMPONENT_CATALOG_ITEMS.length;
  const countLabel = `${count} ${count === 1 ? "component" : "components"}`;

  return (
    <>
      {/* Package manager tabs + shadcn install command row */}
      <section aria-label="Installation">
        <ComponentInstallBar selectedSlug={selectedSlug} />
      </section>

      {/* Structural gap band — no data yet; reserved between install bar and catalog toolbar */}
      <div className="component-gap-band" aria-hidden="true">
        <DraftingRail className="h-full" />
      </div>

      {/* Catalog count, view toggle, and live preview/list stage */}
      <section aria-label="Component catalog">
        <div className="component-rule-row">
          <DraftingRail>
            <div className="component-toolbar-row">
              <p className="component-count-text">{countLabel}</p>

              <div
                role="group"
                aria-label="Catalog view mode"
                className="component-view-toggle"
              >
                <button
                  type="button"
                  aria-label="List view"
                  aria-pressed={viewMode === "list"}
                  onClick={() => setViewMode("list")}
                  className="component-view-btn"
                >
                  <ListIcon
                    className="h-3.5 w-3.5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </button>

                <button
                  type="button"
                  aria-label="Grid view"
                  aria-pressed={viewMode === "grid"}
                  onClick={() => setViewMode("grid")}
                  className="component-view-btn"
                >
                  <LayoutGridIcon
                    className="h-3.5 w-3.5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>
          </DraftingRail>
        </div>

        <div className="component-rule-row component-rule-row-end">
          <DraftingRail>
            {count === 0 ? (
              <div className="component-empty-stage">
                <p className="component-empty-title">
                  No components published yet.
                </p>
                <p className="component-empty-desc">
                  Ready for custom previews, shadcn registry entries, and npm
                  packages.
                </p>
              </div>
            ) : (
              <div data-view={viewMode} className="component-catalog-container">
                {COMPONENT_CATALOG_ITEMS.map((item) => (
                  <CatalogRow
                    key={item.id}
                    item={item}
                    isSelected={item.slug === selectedSlug}
                    onSelect={setSelectedSlug}
                  />
                ))}
              </div>
            )}
          </DraftingRail>
        </div>
      </section>
    </>
  );
}
