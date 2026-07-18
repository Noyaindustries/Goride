"use client";

import type { PublicHomeBanner, HomeBannerPlacement } from "@/lib/public/home-banners";
import { HomeConfigurableBanner } from "./HomeConfigurableBanner";

type HomePlacementBannerProps = {
  banners: Partial<Record<HomeBannerPlacement, PublicHomeBanner>> | null | undefined;
  placement: HomeBannerPlacement;
};

export function HomePlacementBanner({ banners, placement }: HomePlacementBannerProps) {
  const banner = banners?.[placement];
  if (!banner) return null;
  return <HomeConfigurableBanner banner={banner} />;
}
