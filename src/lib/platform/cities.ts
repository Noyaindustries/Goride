/** Villes CI (liste conservée pour la validation serveur ; plus de sélecteur ville dans l'UI). */
export const GORIDE_CITIES = [
  "Abidjan",
  "Bouaké",
  "Yamoussoukro",
  "San-Pédro",
  "Korhogo",
] as const;

export type GorideCity = (typeof GORIDE_CITIES)[number];

export const DEFAULT_GORIDE_CITY: GorideCity = "Abidjan";

export function isGorideCity(value: string): value is GorideCity {
  return (GORIDE_CITIES as readonly string[]).includes(value);
}
