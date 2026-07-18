export type PlaceSearchHit = {
  id: string;
  name: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
};

type NominatimAddress = {
  house_number?: string;
  road?: string;
  neighbourhood?: string;
  suburb?: string;
  city?: string;
  town?: string;
  village?: string;
  municipality?: string;
  county?: string;
  state?: string;
  country?: string;
};

type NominatimResult = {
  place_id: number;
  name?: string;
  display_name: string;
  lat: string;
  lon: string;
  type?: string;
  class?: string;
  address?: NominatimAddress;
};

type PhotonFeature = {
  geometry: { coordinates: [number, number] };
  properties: {
    osm_id: number;
    osm_type: string;
    name?: string;
    street?: string;
    housenumber?: string;
    city?: string;
    state?: string;
    country?: string;
    district?: string;
    suburb?: string;
    locality?: string;
  };
};

const STREET_TYPES = new Set([
  "residential",
  "tertiary",
  "secondary",
  "primary",
  "trunk",
  "living_street",
  "pedestrian",
  "unclassified",
  "service",
  "road",
  "footway",
  "cycleway",
  "track",
  "path",
]);

function extractCity(address?: NominatimAddress): string {
  if (!address) return "";
  return (
    address.city ??
    address.town ??
    address.village ??
    address.municipality ??
    address.suburb ??
    address.county ??
    address.state ??
    ""
  );
}

function isStreetResult(item: NominatimResult): boolean {
  if (item.class === "highway") return true;
  return Boolean(item.type && STREET_TYPES.has(item.type));
}

function buildPlaceLabel(item: NominatimResult): { name: string; address: string } {
  const addr = item.address;
  const road = addr?.road?.trim();
  const house = addr?.house_number?.trim();
  const city = extractCity(addr);

  if (road) {
    const name = house ? `${house} ${road}` : road;
    const addressParts = [addr?.neighbourhood, addr?.suburb, city, addr?.state, addr?.country].filter(
      Boolean,
    );
    return { name, address: addressParts.join(", ") };
  }

  if (isStreetResult(item) && item.name?.trim()) {
    const addressParts = [addr?.neighbourhood, addr?.suburb, city, addr?.state, addr?.country].filter(
      Boolean,
    );
    return { name: item.name.trim(), address: addressParts.join(", ") };
  }

  const name =
    item.name?.trim() ||
    item.display_name.split(",")[0]?.trim() ||
    "Lieu";
  const addressParts = item.display_name
    .split(",")
    .slice(1, 6)
    .map((part) => part.trim())
    .filter(Boolean);

  return { name, address: addressParts.join(", ") };
}

export function mapNominatimResults(results: NominatimResult[]): PlaceSearchHit[] {
  return results
    .map((item) => {
      const { name, address } = buildPlaceLabel(item);
      const city = extractCity(item.address) || "";

      return {
        id: `osm-${item.place_id}`,
        name,
        address,
        city,
        latitude: Number.parseFloat(item.lat),
        longitude: Number.parseFloat(item.lon),
      };
    })
    .filter((hit) => Number.isFinite(hit.latitude) && Number.isFinite(hit.longitude));
}

function mapPhotonResults(features: PhotonFeature[]): PlaceSearchHit[] {
  return features
    .map((feature, index) => {
      const props = feature.properties;
      const [longitude, latitude] = feature.geometry.coordinates;
      const road = props.street?.trim();
      const house = props.housenumber?.trim();
      const poiName = props.name?.trim();

      const name =
        road && house
          ? `${house} ${road}`
          : road || poiName || props.locality?.trim() || props.suburb?.trim() || "Lieu";

      const addressParts = [
        props.district,
        props.suburb,
        props.locality,
        props.city,
        props.state,
        props.country,
      ].filter(Boolean);

      return {
        id: `photon-${props.osm_type}-${props.osm_id}-${index}`,
        name,
        address: addressParts.join(", "),
        city: props.city ?? props.locality ?? props.state ?? "",
        latitude,
        longitude,
      };
    })
    .filter((hit) => Number.isFinite(hit.latitude) && Number.isFinite(hit.longitude));
}

function dedupeHits(hits: PlaceSearchHit[]): PlaceSearchHit[] {
  const seen = new Set<string>();
  const unique: PlaceSearchHit[] = [];
  for (const hit of hits) {
    const key = `${hit.name.toLowerCase()}|${hit.address.toLowerCase()}|${hit.latitude.toFixed(3)}|${hit.longitude.toFixed(3)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(hit);
  }
  return unique;
}

async function fetchNominatim(
  query: string,
  options?: { countrycodes?: string; limit?: number },
): Promise<NominatimResult[]> {
  const params = new URLSearchParams({
    q: query,
    format: "json",
    addressdetails: "1",
    limit: String(options?.limit ?? 25),
    "accept-language": "fr",
  });
  if (options?.countrycodes) {
    params.set("countrycodes", options.countrycodes);
  }

  const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
    headers: {
      "User-Agent": "GoRide/1.0 (https://goride.app; reservations@goride.app)",
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!response.ok) return [];
  return (await response.json()) as NominatimResult[];
}

async function fetchPhoton(query: string): Promise<PlaceSearchHit[]> {
  const url = new URL("https://photon.komoot.io/api/");
  url.searchParams.set("q", query);
  url.searchParams.set("lang", "fr");
  url.searchParams.set("limit", "20");

  const response = await fetch(url.toString(), {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!response.ok) return [];
  const data = (await response.json()) as { features?: PhotonFeature[] };
  return mapPhotonResults(data.features ?? []);
}

/** Recherche mondiale : rues, quartiers, villes, POI, aéroports, etc. */
export async function searchPlaces(query: string): Promise<PlaceSearchHit[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const [nominatimGlobal, photon] = await Promise.all([
    fetchNominatim(trimmed, { limit: 25 }),
    fetchPhoton(trimmed),
  ]);

  let hits = dedupeHits([...mapNominatimResults(nominatimGlobal), ...photon]);

  if (hits.length < 10) {
    await new Promise((resolve) => setTimeout(resolve, 1100));
    const nominatimLocal = await fetchNominatim(trimmed, { countrycodes: "ci", limit: 15 });
    hits = dedupeHits([...hits, ...mapNominatimResults(nominatimLocal)]);
  }

  return hits.slice(0, 25);
}
