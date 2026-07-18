import {
  HOME_BANNER_PLACEMENTS,
  HOME_BANNER_PLACEMENT_LABELS,
} from "@/lib/public/home-banners";

export type SettingsSectionLink = {
  id: string;
  label: string;
  icon: string;
  indent?: boolean;
};

export const SETTINGS_FORM_SECTIONS: SettingsSectionLink[] = [
  { id: "settings-home-banners", label: "Bannières page d'accueil", icon: "fa-images" },
  ...HOME_BANNER_PLACEMENTS.map((placement) => ({
    id: `settings-banner-${placement}`,
    label: HOME_BANNER_PLACEMENT_LABELS[placement],
    icon: "fa-rectangle-ad",
    indent: true,
  })),
  { id: "settings-footer", label: "Pied de page", icon: "fa-paragraph" },
  { id: "settings-platform", label: "Paramètres plateforme", icon: "fa-sliders" },
  { id: "settings-identity", label: "Identité & marque", icon: "fa-palette", indent: true },
  { id: "settings-business", label: "Règles métier & tarifs", icon: "fa-coins", indent: true },
  { id: "settings-zone-tariffs", label: "Tarifs Abidjan / hors Abidjan", icon: "fa-map-location-dot" },
  { id: "settings-categories", label: "Catégories véhicules", icon: "fa-tags" },
];

export function scrollToSettingsSection(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  if (history.replaceState) {
    history.replaceState(null, "", `#${id}`);
  } else {
    window.location.hash = id;
  }
}
