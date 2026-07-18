const EARTH_RADIUS_KM = 6371;

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

export function isInsideCircle(
  lat: number,
  lng: number,
  centerLat: number,
  centerLng: number,
  radiusKm: number,
): boolean {
  return haversineKm(lat, lng, centerLat, centerLng) <= radiusKm;
}

/** Décalage déterministe pour simulation GPS temps réel (en_location). */
export function simulatedLiveOffset(vehicleId: string, at = Date.now()): { dLat: number; dLng: number } {
  let hash = 0;
  for (let i = 0; i < vehicleId.length; i++) hash = (hash + vehicleId.charCodeAt(i) * (i + 1)) % 9973;
  const t = at / 45_000;
  const phase = (hash % 360) * (Math.PI / 180);
  return {
    dLat: Math.sin(t + phase) * 0.012,
    dLng: Math.cos(t * 0.85 + phase) * 0.012,
  };
}
