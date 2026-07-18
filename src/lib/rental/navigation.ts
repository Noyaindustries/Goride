import { estimateTrafficDelayFactor } from "@/lib/rental/alerts";
import { haversineKm } from "@/lib/fleet/geo";

export type NavigationRoute = {
  distanceKm: number;
  durationMinutes: number;
  durationInTrafficMinutes: number;
  geometry: [number, number][];
  destination: { label: string; latitude: number; longitude: number };
};

type OsrmRouteResponse = {
  routes?: {
    distance: number;
    duration: number;
    geometry?: { coordinates: [number, number][] };
  }[];
};

export async function fetchDrivingRoute(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number; label: string },
): Promise<NavigationRoute> {
  const coords = `${from.longitude},${from.latitude};${to.longitude},${to.latitude}`;
  const url = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`;

  try {
    const res = await fetch(url, { next: { revalidate: 60 } });
    const data = (await res.json()) as OsrmRouteResponse;
    const route = data.routes?.[0];
    if (route) {
      const factor = estimateTrafficDelayFactor();
      const durationMinutes = Math.max(1, Math.round(route.duration / 60));
      return {
        distanceKm: Math.round((route.distance / 1000) * 10) / 10,
        durationMinutes,
        durationInTrafficMinutes: Math.round(durationMinutes * factor),
        geometry:
          route.geometry?.coordinates.map(([lng, lat]) => [lat, lng] as [number, number]) ??
          fallbackGeometry(from, to),
        destination: { label: to.label, latitude: to.latitude, longitude: to.longitude },
      };
    }
  } catch {
    /* fallback below */
  }

  const straightKm = haversineKm(from.latitude, from.longitude, to.latitude, to.longitude);
  const durationMinutes = Math.max(5, Math.round((straightKm / 35) * 60));
  const factor = estimateTrafficDelayFactor();

  return {
    distanceKm: Math.round(straightKm * 10) / 10,
    durationMinutes,
    durationInTrafficMinutes: Math.round(durationMinutes * factor),
    geometry: fallbackGeometry(from, to),
    destination: { label: to.label, latitude: to.latitude, longitude: to.longitude },
  };
}

function fallbackGeometry(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number },
): [number, number][] {
  return [
    [from.latitude, from.longitude],
    [to.latitude, to.longitude],
  ];
}
