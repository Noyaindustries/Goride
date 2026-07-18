/** Coordonnées par défaut pour les agences (Côte d'Ivoire). */
const CITY_COORDS: Record<string, { latitude: number; longitude: number }> = {
  abidjan: { latitude: 5.3599, longitude: -4.0083 },
  "grand-bassam": { latitude: 5.2118, longitude: -3.7389 },
  bouaké: { latitude: 7.6939, longitude: -5.0303 },
  yamoussoukro: { latitude: 6.8276, longitude: -5.2893 },
  sanpedro: { latitude: 4.7485, longitude: -6.6363 },
};

export function resolveAgencyCoordinates(
  city: string,
  latitude?: number | null,
  longitude?: number | null,
): { latitude: number; longitude: number } {
  if (
    latitude != null &&
    longitude != null &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude)
  ) {
    return { latitude, longitude };
  }
  const key = city.trim().toLowerCase();
  return CITY_COORDS[key] ?? CITY_COORDS.abidjan;
}
