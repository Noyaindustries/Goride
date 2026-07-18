import type { HomeBannerPlacement } from "@/lib/public/home-banners";

export type HomeBannerFormRow = {
  placement: HomeBannerPlacement;
  title: string;
  subtitle: string;
  imageUrl: string;
  linkHref: string;
  linkLabel: string;
  isActive: boolean;
};

export const OPEN_HOME_BANNER_EDITOR_EVENT = "goride-open-home-banner-editor";

export function openHomeBannerEditor(placement?: HomeBannerPlacement) {
  window.dispatchEvent(
    new CustomEvent(OPEN_HOME_BANNER_EDITOR_EVENT, {
      detail: { placement },
    }),
  );
}
