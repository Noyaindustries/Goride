"use client";

import { Fragment } from "react";
import type { VehicleListItem } from "@/components/vehicles/VehicleCard";
import type { PublicHomeBanner, HomeBannerPlacement } from "@/lib/public/home-banners";
import type { PublicHomeVehicleSections } from "@/lib/public/home-sections";
import type { HomeSearchState } from "@/lib/home-search";
import { HomePlacementBanner } from "./HomePlacementBanner";
import { HomeStatsStrip, type HomeStatItem } from "./HomeStatsStrip";
import { HomeVehicleStrip } from "./HomeVehicleStrip";

function isSuvCategory(category: string) {
  const key = category.toLowerCase();
  return key === "suv" || key === "uv";
}

function isElectriqueCategory(category: string) {
  return category.toLowerCase() === "electrique";
}

type HomeCuratedSectionsProps = {
  sections: PublicHomeVehicleSections | null | undefined;
  banners: Partial<Record<HomeBannerPlacement, PublicHomeBanner>> | null | undefined;
  search: Pick<HomeSearchState, "startDate" | "endDate" | "city" | "pickupLocation">;
  catalogHref: string;
  onReserve: (vehicle: VehicleListItem) => void;
  /** Meilleurs prix affichés sous le hero (HomePage) */
  excludeBestPrice?: boolean;
  statsItems?: HomeStatItem[];
};

function hasActiveBanners(
  banners: HomeCuratedSectionsProps["banners"],
): banners is Partial<Record<HomeBannerPlacement, PublicHomeBanner>> {
  return Boolean(banners && Object.keys(banners).length > 0);
}

export function HomeCuratedSections({
  sections,
  banners,
  search,
  catalogHref,
  onReserve,
  excludeBestPrice = false,
  statsItems,
}: HomeCuratedSectionsProps) {
  const favorites = sections?.favorites ?? [];
  const byCategory = sections?.byCategory ?? [];
  const byBrand = sections?.byBrand ?? [];
  const bestPrice = sections?.bestPrice ?? [];

  const hasVehicleContent =
    favorites.length > 0 ||
    byCategory.length > 0 ||
    byBrand.length > 0 ||
    (!excludeBestPrice && bestPrice.length > 0);

  if (!hasVehicleContent && !hasActiveBanners(banners)) return null;

  return (
    <div className="home-curated-stack">
      {!excludeBestPrice && bestPrice.length > 0 ? (
        <HomeVehicleStrip
          id="home-best-price"
          label="Bon plan"
          title="Meilleurs prix"
          vehicles={bestPrice}
          search={search}
          catalogHref={catalogHref}
          onReserve={onReserve}
        />
      ) : null}

      {!excludeBestPrice ? (
        <HomePlacementBanner banners={banners} placement="after_best_price" />
      ) : null}

      {favorites.length > 0 ? (
        <HomeVehicleStrip
          id="home-favorites"
          label="Sélection"
          title="Véhicules favoris"
          vehicles={favorites}
          search={search}
          catalogHref={catalogHref}
          onReserve={onReserve}
        />
      ) : null}

      <HomePlacementBanner banners={banners} placement="after_favorites" />

      {byCategory.map((group) => (
        <Fragment key={group.category}>
          <HomeVehicleStrip
            label="Catégorie"
            title={group.label}
            vehicles={group.vehicles}
            search={search}
            catalogHref={catalogHref}
            onReserve={onReserve}
          />
          {isSuvCategory(group.category) && statsItems?.length ? (
            <HomeStatsStrip items={statsItems} />
          ) : null}
          {isElectriqueCategory(group.category) ? (
            <HomePlacementBanner banners={banners} placement="after_category_electrique" />
          ) : null}
        </Fragment>
      ))}

      <HomePlacementBanner banners={banners} placement="after_categories" />

      {byBrand.map((group) => (
        <HomeVehicleStrip
          key={group.brand}
          label="Marque"
          title={group.brand}
          vehicles={group.vehicles}
          search={search}
          catalogHref={catalogHref}
          onReserve={onReserve}
        />
      ))}

      <HomePlacementBanner banners={banners} placement="after_brands" />
    </div>
  );
}
