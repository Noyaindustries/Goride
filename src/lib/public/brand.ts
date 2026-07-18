/** Nom de marque par défaut (config admin surchargeable via branding public). */
export const DEFAULT_APP_NAME = "GoRide";
export const DEFAULT_LOGO_ACCENT = "Ride";

/** Titre d’onglet : « Page — GoRide » */
export function pageTitle(page: string): string {
  return `${page} — ${DEFAULT_APP_NAME}`;
}

/** Titre d’onglet espace admin : « Page — GoRide Admin » */
export function adminPageTitle(page: string): string {
  return `${page} — ${DEFAULT_APP_NAME} Admin`;
}

/** Libellé agence / point de retrait */
export function agencyLabel(city: string): string {
  return `${DEFAULT_APP_NAME} — ${city}`;
}
