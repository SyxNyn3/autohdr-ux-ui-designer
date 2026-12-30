"use client";
import { useRouter, useSearchParams } from "@/routing";
import { useRef, useState } from "react";
import { Button } from "@/shared/components/Button";
import { Tabs } from "@/shared/components/Tabs";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { ChevronRightIcon } from "@/shared/icons/ChevronRightIcon";
import { ListingCreateTour } from "@/offline";
import { confirmHidingUploadProgress } from "@/fixtures";
import { resolveCatalogOption } from "@/shared/models/config/catalog-navigation";
import {
  resolveCatalogSort
} from "@/shared/models/config/catalog-sort";
import { NEW_MODEL_CATEGORIES } from "@/shared/models/config/new-models-navigation";
import {
  EDIT_LANDING_TABS,
  editLandingHref,
  editLandingTab
} from "../_config/edit-landing";
import { useEditLandingTabMotion } from "../_hooks/useEditLandingTabMotion";
import s from "./EditLanding.styles";
import { CatalogBrowser } from "@/shared/models/components/CatalogBrowser";
import { SideNav } from "../../../side-nav";

function EditLanding() {
  const params = useSearchParams();
  const router = useRouter();
  const isMobile = useMediaQuery("(max-width: 767px)");
  const selected = editLandingTab(params.get("tab"));
  const sort = resolveCatalogSort(params.get("sort"));
  const navigationRef = useRef(null);
  const categoryOption = selected.kind ? resolveCatalogOption(
    params.get("category"),
    NEW_MODEL_CATEGORIES[selected.kind]
  ) : void 0;
  const category = categoryOption?.value ?? "all";
  const inMobileCategory = isMobile && selected.kind !== "models" && Boolean(categoryOption);
  useEditLandingTabMotion(
    navigationRef,
    EDIT_LANDING_TABS.findIndex((tab) => tab.id === selected.id),
    !inMobileCategory && isMobile
  );
  const navigate = (tab, nextCategory, nextSort = sort) => {
    router.push(
      editLandingHref(params.toString(), tab, nextCategory, nextSort),
      // Always land at the top: switching destinations (or refining a
      // category/sort) should show the intro and first row of results, not
      // wherever the previous page left the scroll position.
      { scroll: true }
    );
  };
  // Same guard the horizontal Tabs applied: leaving New Upload mid-edit asks
  // before hiding in-progress upload progress.
  const pickTab = (tab) => {
    if (selected.id === "upload" && tab !== "upload" && !confirmHidingUploadProgress()) return;
    navigate(tab);
  };
  const content = selected.kind ? <CatalogBrowser
    key={selected.kind}
    kind={selected.kind}
    category={category}
    hasCategory={Boolean(categoryOption)}
    onCategory={(next) => navigate(selected.id, next)}
    sort={sort}
    onSort={(next) => navigate(selected.id, category, next)}
  /> : <>
    {/* The real signed-out homepage hero (autohdr.com "zeros and ones turn
        into a house" intro), pulled from their CDN as a local asset. */}
    <div className="binary-hero" aria-hidden="true">
      <video src="./media/autohdr-hero.mp4" autoPlay muted loop playsInline preload="auto" />
    </div>
    <ListingCreateTour className={s.upload} hideHeadingOnMobile />
  </>;
  return <main className={s.landing} data-edit-landing>
      {isMobile ? <>
        <nav
    ref={navigationRef}
    className={`${s.navigation} kit-mobile-tabs ${inMobileCategory ? s.categoryNavigation : ""}`}
    aria-label="Create a listing"
  >
          {inMobileCategory ? <Button
    variant="glass"
    size="md"
    className="grad-move h-10 gap-2 px-4 text-sm"
    onClick={() => navigate(selected.id, null)}
  >
              <ChevronRightIcon className="size-4 rotate-180" />
              {selected.kind === "templates" ? "View All Video Templates" : `Back to ${selected.label}`}
            </Button> : <Tabs
    tabs={EDIT_LANDING_TABS.map(({ id, label }) => ({ id, label }))}
    value={selected.id}
    onChange={(tab) => {
      if (tab !== selected.id) navigate(tab);
    }}
    guardInFlightUpload={selected.id === "upload"}
    containerClassName="w-fit"
    itemClassName="max-md:px-2 max-md:text-sm max-[380px]:px-1! max-[380px]:text-[13px]!"
  />}
        </nav>
        {content}
      </> : <div className="kit-side-layout">
        <SideNav selectedId={selected.id} onPick={pickTab} />
        <div className="kit-side-main">
          {content}
        </div>
      </div>}
    </main>;
}
export {
  EditLanding
};
