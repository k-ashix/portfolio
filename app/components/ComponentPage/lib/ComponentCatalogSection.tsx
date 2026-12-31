"use client";

import { useCallback, useState } from "react";
import { LayoutGridIcon, ListIcon } from "lucide-react";
import { DraftingRail } from "@/app/components/DraftingFrame";
import { Tooltip } from "@/app/components/Tooltip";
import {
  COMPONENT_CATALOG_ITEMS,
  type ComponentCatalogItem,
  type ComponentViewMode,
} from "./componentData";
import { ComponentInstallBar } from "./ComponentInstallBar";
import { ComponentPreviewStage } from "./ComponentPreviewStage";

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

function BentoTile({
  item,
  isActive,
  isSelected,
  onHoverActivate,
  onHoverLeave,
  onSelect,
}: {
  item: ComponentCatalogItem;
  isActive: boolean;
  isSelected: boolean;
  onHoverActivate: (slug: string) => void;
  onHoverLeave: (slug: string) => void;
  onSelect: (slug: string) => void;
}) {
  const span = item.bentoSpan ?? "compact";

  return (
    <article
      data-span={span}
      data-slug={item.slug}
      data-active={isActive}
      data-selected={isSelected}
      onPointerEnter={(event) => {
        // Capability-gated activation: desktop fine pointers activate on hover;
        // touch/coarse devices activate strictly on tap/click.
        if (
          event.pointerType === "mouse" &&
          typeof window !== "undefined" &&
          window.matchMedia("(hover: hover) and (pointer: fine)").matches
        ) {
          onHoverActivate(item.slug);
        }
      }}
      onPointerMove={(event) => {
        if (
          event.pointerType === "mouse" &&
          typeof window !== "undefined" &&
          window.matchMedia("(hover: hover) and (pointer: fine)").matches
        ) {
          const rect = event.currentTarget.getBoundingClientRect();
          event.currentTarget.style.setProperty(
            "--glow-x",
            `${event.clientX - rect.left}px`
          );
          event.currentTarget.style.setProperty(
            "--glow-y",
            `${event.clientY - rect.top}px`
          );
        }
      }}
      onPointerLeave={(event) => {
        if (
          event.pointerType === "mouse" &&
          typeof window !== "undefined" &&
          window.matchMedia("(hover: hover) and (pointer: fine)").matches
        ) {
          onHoverLeave(item.slug);
        }
      }}
      onClick={() => onSelect(item.slug)}
      className="component-bento-tile"
    >
      <div className="component-bento-body">
        <ComponentPreviewStage
          slug={item.slug}
          isActive={isActive}
          mode="tile"
        />
      </div>

      <div className="component-bento-caption">
        <span className="component-bento-name">{item.name}</span>
        {item.renderMeta && (
          <span className="component-bento-meta">{item.renderMeta}</span>
        )}
      </div>
    </article>
  );
}

/**
 * Interactive catalog coordinator owning package-manager install bar slug
 * syncing, `list` / `grid` view mode, and single-active preview coordination.
 */
export function ComponentCatalogSection() {
  // Default to compact list view with no preview rendered until a row is clicked.
  const [viewMode, setViewMode] = useState<ComponentViewMode>("list");
  const [selectedSlug, setSelectedSlug] = useState<string | undefined>(
    COMPONENT_CATALOG_ITEMS[0]?.slug
  );
  const [expandedListSlug, setExpandedListSlug] = useState<string | null>(null);
  const [activeTileSlug, setActiveTileSlug] = useState<string | null>(null);

  const handleListSelect = useCallback((slug: string) => {
    setSelectedSlug(slug);
    setActiveTileSlug(slug);
    setExpandedListSlug((current) => (current === slug ? null : slug));
  }, []);

  const handleTileSelect = useCallback((slug: string) => {
    setSelectedSlug(slug);
    setActiveTileSlug(slug);
  }, []);

  const handleHoverActivate = useCallback((slug: string) => {
    setActiveTileSlug(slug);
    setSelectedSlug(slug);
  }, []);

  const handleHoverLeave = useCallback((slug: string) => {
    setActiveTileSlug((current) => (current === slug ? null : current));
  }, []);

  const count = COMPONENT_CATALOG_ITEMS.length;
  const countLabel = `${count} ${count === 1 ? "component" : "components"}`;

  return (
    <>
      {/* Package manager tabs + shadcn install command row */}
      <section aria-label="Installation">
        <ComponentInstallBar selectedSlug={selectedSlug} />
      </section>

      {/* Structural gap band between install bar and catalog toolbar */}
      <div className="component-gap-band" aria-hidden="true">
        <DraftingRail className="h-full" />
      </div>

      {/* Catalog count, view toggle, and live preview / bento showcase */}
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
                <Tooltip label="List view" placement="top">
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
                </Tooltip>

                <Tooltip label="Grid view" placement="top" align="end">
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
                </Tooltip>
              </div>
            </div>
          </DraftingRail>
        </div>

        {count === 0 ? (
          <div className="component-rule-row component-rule-row-end">
            <DraftingRail>
              <div className="component-empty-stage">
                <p className="component-empty-title">
                  No components published yet.
                </p>
                <p className="component-empty-desc">
                  Ready for custom previews, shadcn registry entries, and npm
                  packages.
                </p>
              </div>
            </DraftingRail>
          </div>
        ) : viewMode === "list" ? (
          <>
            <div className="component-rule-row component-rule-row-end">
              <DraftingRail>
                <div data-view="list" className="component-catalog-container">
                  {COMPONENT_CATALOG_ITEMS.map((item) => (
                    <CatalogRow
                      key={item.id}
                      item={item}
                      isSelected={item.slug === expandedListSlug}
                      onSelect={handleListSelect}
                    />
                  ))}
                </div>
              </DraftingRail>
            </div>

            {expandedListSlug && (
              <div className="component-rule-row component-rule-row-end">
                <DraftingRail>
                  <ComponentPreviewStage
                    slug={expandedListSlug}
                    isActive={true}
                    mode="stage"
                  />
                </DraftingRail>
              </div>
            )}
          </>
        ) : (
          <div className="component-rule-row component-rule-row-end component-bento-band">
            <div className="component-bento-grid" data-view="grid">
              {COMPONENT_CATALOG_ITEMS.map((item) => (
                <BentoTile
                  key={item.id}
                  item={item}
                  isActive={item.slug === activeTileSlug}
                  isSelected={item.slug === selectedSlug}
                  onHoverActivate={handleHoverActivate}
                  onHoverLeave={handleHoverLeave}
                  onSelect={handleTileSelect}
                />
              ))}
            </div>
          </div>
        )}
      </section>
    </>
  );
}
