import { buildPublicHomeData } from "@/lib/public/home-data";
import { getActiveHomeBanners } from "@/lib/admin/home-banners";
import { buildPublicHomeVehicleSections } from "@/lib/public/home-sections";
import { getPublicBranding } from "@/lib/public/branding";
import type { PublicHomeData } from "@/lib/public/home-data";
import type { PublicBranding } from "@/lib/public/branding";
import type { PublicHomeBanner, HomeBannerPlacement } from "@/lib/public/home-banners";
import type { PublicHomeVehicleSections } from "@/lib/public/home-sections";

export type PublicHomePayload = PublicHomeData & {
  branding: PublicBranding;
  vehicleSections: PublicHomeVehicleSections;
  banners: Partial<Record<HomeBannerPlacement, PublicHomeBanner>>;
};

export async function buildPublicHomePayload(): Promise<PublicHomePayload> {
  const [base, branding, vehicleSections, banners] = await Promise.all([
    buildPublicHomeData(),
    getPublicBranding(),
    buildPublicHomeVehicleSections(),
    getActiveHomeBanners(),
  ]);

  return {
    ...base,
    branding,
    vehicleSections,
    banners,
  };
}
