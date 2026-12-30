"use client";
import "./catalog.css";
import { useState } from "react";
import { Button } from "@/shared/components/Button";
import { catalog } from "@/fixtures";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { ChevronRightIcon } from "@/shared/icons/ChevronRightIcon";
import { modelCardAppearance } from "@/shared/listing/components/model-card-appearance";
import { CATALOG_CATEGORY_TITLES } from "../config/catalog-intro";
import { resolveCatalogOption } from "../config/catalog-navigation";
import { NEW_MODEL_CATEGORIES } from "../config/new-models-navigation";
import { ALL_CATEGORY_LABELS } from "../config/new-models-preview";
import { familyLabels } from "../types";
import s from "./CatalogBrowser.styles";
import { CatalogCategoryGrid } from "./CatalogCategoryGrid";
import { CatalogCategoryToolbar } from "./CatalogCategoryToolbar";
import { CatalogIntro } from "./CatalogIntro";
import { CatalogModelCard } from "./CatalogModelCard";
import { CreatePresetCard } from "./CreatePresetCard";
import { catalogAsset, filterCatalogAssets } from "./catalog-results";
import { PersonalModels } from "@/offline";
import { TrainModelCard } from "./TrainModelCard";
const COLLAPSED_MODEL_COUNT = 9;
function CatalogBrowser({
  kind,
  category,
  hasCategory,
  onCategory,
  sort,
  onSort
}) {
  const isMobile = useMediaQuery("(max-width: 767px)");
  const [expandedFor, setExpandedFor] = useState("");
  const [query, setQuery] = useState("");
  const selectedCategory = resolveCatalogOption(category, NEW_MODEL_CATEGORIES[kind])?.value ?? "all";
  const selectionKey = `${kind}/${selectedCategory}/${sort}/${query}`;
  const expanded = expandedFor === selectionKey;
  // Text search runs over the catalog entry and its display card so both the
  // tool name and the credited creator match.
  const needle = query.trim().toLowerCase();
  const results = filterCatalogAssets(catalog, kind, selectedCategory, sort).filter((asset) => {
    if (!needle) return true;
    const displayAsset = catalogAsset(asset);
    return [asset.title, asset.summary, asset.creator, displayAsset?.title, displayAsset?.author]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(needle);
  });
  // On phones the catalog opens on a category grid; typing in the search
  // field jumps straight to matching results instead of the grid.
  const showCategories = isMobile && kind !== "models" && !hasCategory && !needle;
  const visibleResults = isMobile || expanded ? results : results.slice(0, COLLAPSED_MODEL_COUNT);
  return <div className={s.contents}>
      {(!isMobile || kind === "models" || showCategories) && <CatalogIntro kind={kind} />}
      {!isMobile && <CatalogCategoryToolbar
    kind={kind}
    category={selectedCategory}
    onCategory={onCategory}
    sort={sort}
    onSort={onSort}
  />}
      <div className="kit-catalog-search">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={`Search ${familyLabels[kind].toLowerCase()} by name or creator`}
          aria-label={`Search ${familyLabels[kind].toLowerCase()}`}
        />
        {query && (
          <button type="button" aria-label="Clear search" onClick={() => setQuery("")}>×</button>
        )}
      </div>
      {showCategories ? <section aria-label={CATALOG_CATEGORY_TITLES[kind]}>
          <CatalogCategoryGrid
    kind={kind}
    assets={catalog}
    onCategory={onCategory}
  />
        </section> : <>
          <section
    className={s.library}
    aria-label={`${familyLabels[kind]} examples`}
  >
            <div className={`${modelCardAppearance.grid} ${s.mobileMosaic}`}>
              {!isMobile && kind === "models" && <TrainModelCard />}
              {!isMobile && (kind === "photo" || kind === "video") && <CreatePresetCard />}
              {visibleResults.map((asset) => <div
    key={asset.id}
    data-asset-id={asset.id}
    data-asset-kind={asset.kind}
    className={s.resultCard}
  >
                  <CatalogModelCard
    asset={catalogAsset(asset)}
    compact
    showCreatorLink={kind === "video"}
    autoPlayWhenVisible={isMobile || kind === "video" || kind === "templates"}
    showSoundControl={kind === "templates"}
  />
                </div>)}
            </div>
            {!isMobile && results.length > COLLAPSED_MODEL_COUNT && <div className={s.showMore}>
                <Button
    variant="dark"
    onClick={() => setExpandedFor(expanded ? "" : selectionKey)}
    aria-expanded={expanded}
  >
                  {expanded ? "Show less" : "Show more"}
                  <span
    className={`flex transition-transform duration-300 ${expanded ? "-rotate-90" : ""}`}
  >
                    <ChevronRightIcon />
                  </span>
                </Button>
              </div>}
            {!results.length && <div className={s.empty}>
                <h3>{needle ? `No ${familyLabels[kind].toLowerCase()} match “${query.trim()}”.` : "No looks match yet."}</h3>
                <p>{needle ? "Try a different name or creator." : "Try another category."}</p>
                <Button
    variant="glass"
    size="sm"
    onClick={() => onCategory("all")}
  >
                  {ALL_CATEGORY_LABELS[kind]}
                </Button>
              </div>}
          </section>
        </>}
      {isMobile && kind === "photo" && <section className={s.accountSection} aria-label="Your presets">
            <PersonalModels key={kind} presetType={kind} catalogPresentation />
          </section>}
    </div>;
}
export {
  CatalogBrowser
};
