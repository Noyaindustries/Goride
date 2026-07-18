import { isVehiclePhotoApiUrl } from "@/lib/fleet/vehicle-photo-url";
import { isVercelBlobStorageUrl, vehicleImageDisplayUrl } from "@/lib/uploads/blob-url";

const LOCAL = (slug: string) => `/vehicles/${slug}.jpg`;

/** Images locales autorisées (dossier public/vehicles). */
export const VEHICLE_IMAGE_SLUGS = [
  "bmw-x5",
  "compacte",
  "economique",
  "electrique",
  "hyundai-tucson",
  "kia-sportage",
  "luxe",
  "mercedes-classe-e",
  "peugeot-208",
  "porsche-cayenne",
  "premium",
  "renault-clio",
  "suv",
  "tesla-model-3",
  "toyota-corolla",
] as const;

export type VehicleImageSlug = (typeof VEHICLE_IMAGE_SLUGS)[number];

export const VEHICLE_IMAGE_PATHS = VEHICLE_IMAGE_SLUGS.map((s) => LOCAL(s));

export const HERO_SHOWCASE_SLIDES: {
  src: string;
  label: string;
  tag: string;
}[] = [
  { src: LOCAL("porsche-cayenne"), label: "Porsche Cayenne", tag: "Luxe" },
  { src: LOCAL("tesla-model-3"), label: "Tesla Model 3", tag: "Électrique" },
  { src: LOCAL("bmw-x5"), label: "BMW X5", tag: "SUV Premium" },
  { src: LOCAL("mercedes-classe-e"), label: "Mercedes Classe E", tag: "Berline" },
  { src: LOCAL("renault-clio"), label: "Renault Clio", tag: "Économique" },
];

const VEHICLE_IMAGE_MAP: Record<string, string> = {
  "Renault-Clio V": LOCAL("renault-clio"),
  "Peugeot-208": LOCAL("peugeot-208"),
  "Peugeot-3008": LOCAL("suv"),
  "Tesla-Model 3": LOCAL("tesla-model-3"),
  "Mercedes-Classe E": LOCAL("mercedes-classe-e"),
  "Volkswagen-Golf 8": LOCAL("compacte"),
  "BMW-Série 3": LOCAL("premium"),
  "Citroën-ë-C4": LOCAL("electrique"),
  "Toyota-Yaris Cross": LOCAL("suv"),
  "Audi-A4 Avant": LOCAL("premium"),
  "Fiat-500": LOCAL("economique"),
  "Hyundai-Tucson": LOCAL("hyundai-tucson"),
  "Renault-Zoé": LOCAL("electrique"),
  "Porsche-Cayenne": LOCAL("porsche-cayenne"),
  "Dacia-Sandero": LOCAL("economique"),
  "Kia-Sportage": LOCAL("kia-sportage"),
  "Peugeot-e-208": LOCAL("electrique"),
  "Volvo-XC60": LOCAL("suv"),
  "Mini-Cooper": LOCAL("compacte"),
  "BMW-X5": LOCAL("bmw-x5"),
  "Tesla-Model Y": LOCAL("tesla-model-3"),
  "Renault-Captur": LOCAL("suv"),
};

export const CATEGORY_FALLBACKS: Record<string, string> = {
  economique: LOCAL("economique"),
  compacte: LOCAL("compacte"),
  suv: LOCAL("suv"),
  premium: LOCAL("premium"),
  luxe: LOCAL("luxe"),
  electrique: LOCAL("electrique"),
  berline: LOCAL("mercedes-classe-e"),
  utilitaire: LOCAL("hyundai-tucson"),
};

const DEFAULT_IMAGE = LOCAL("suv");

function isLocalVehiclePath(url: string): boolean {
  return url.startsWith("/vehicles/") && url.endsWith(".jpg");
}

/** Photo personnalisée (admin / hôte) — pas une image stock public/vehicles. */
export function isCustomVehicleImageUrl(url: string | null | undefined): boolean {
  if (!url?.trim()) return false;
  const u = url.trim();
  if (isLocalVehiclePath(u)) return true;
  if (isVehiclePhotoApiUrl(u)) return true;
  if (isVercelBlobStorageUrl(u)) return true;
  if (u.startsWith("http://") || u.startsWith("https://")) return true;
  return false;
}

const DEFAULT_GALLERY = ["suv", "premium", "compacte", "economique"] as const;

const CATEGORY_GALLERY: Record<string, readonly string[]> = {
  economique: ["economique", "renault-clio", "peugeot-208", "compacte"],
  compacte: ["compacte", "peugeot-208", "renault-clio", "toyota-corolla"],
  suv: ["suv", "kia-sportage", "hyundai-tucson", "bmw-x5"],
  premium: ["premium", "mercedes-classe-e", "bmw-x5", "porsche-cayenne"],
  luxe: ["luxe", "porsche-cayenne", "mercedes-classe-e", "bmw-x5"],
  electrique: ["electrique", "tesla-model-3", "peugeot-208", "compacte"],
};

const GALLERY_BY_VEHICLE: Record<string, readonly string[]> = {
  "Renault-Clio V": ["renault-clio", "economique", "peugeot-208", "compacte"],
  "Peugeot-208": ["peugeot-208", "economique", "renault-clio", "compacte"],
  "Peugeot-3008": ["suv", "kia-sportage", "hyundai-tucson", "peugeot-208"],
  "Tesla-Model 3": ["tesla-model-3", "electrique", "premium", "compacte"],
  "Tesla-Model Y": ["tesla-model-3", "electrique", "suv", "premium"],
  "Mercedes-Classe E": ["mercedes-classe-e", "premium", "luxe", "bmw-x5"],
  "Volkswagen-Golf 8": ["compacte", "peugeot-208", "renault-clio", "premium"],
  "BMW-Série 3": ["premium", "mercedes-classe-e", "bmw-x5", "compacte"],
  "BMW-X5": ["bmw-x5", "suv", "porsche-cayenne", "premium"],
  "Citroën-ë-C4": ["electrique", "tesla-model-3", "compacte", "peugeot-208"],
  "Toyota-Yaris Cross": ["suv", "toyota-corolla", "kia-sportage", "hyundai-tucson"],
  "Toyota-Corolla": ["toyota-corolla", "compacte", "renault-clio", "economique"],
  "Audi-A4 Avant": ["premium", "mercedes-classe-e", "bmw-x5", "compacte"],
  "Fiat-500": ["economique", "peugeot-208", "renault-clio", "compacte"],
  "Hyundai-Tucson": ["hyundai-tucson", "suv", "kia-sportage", "toyota-corolla"],
  "Renault-Zoé": ["electrique", "tesla-model-3", "renault-clio", "compacte"],
  "Porsche-Cayenne": ["porsche-cayenne", "luxe", "bmw-x5", "suv"],
  "Dacia-Sandero": ["economique", "renault-clio", "peugeot-208", "suv"],
  "Kia-Sportage": ["kia-sportage", "suv", "hyundai-tucson", "toyota-corolla"],
  "Peugeot-e-208": ["electrique", "peugeot-208", "tesla-model-3", "compacte"],
  "Volvo-XC60": ["suv", "bmw-x5", "hyundai-tucson", "premium"],
  "Mini-Cooper": ["compacte", "peugeot-208", "premium", "economique"],
  "Renault-Captur": ["suv", "renault-clio", "kia-sportage", "compacte"],
};

function slugToLocalPath(slug: string): string {
  return LOCAL(slug);
}

/** Retourne toujours une image du dossier public/vehicles. */
export function resolveVehicleImageUrl(
  brand: string,
  model: string,
  category?: string,
  imageUrl?: string | null,
): string {
  if (imageUrl && isCustomVehicleImageUrl(imageUrl)) {
    return vehicleImageDisplayUrl(imageUrl.trim());
  }
  return getVehicleImageUrl(brand, model, category);
}

export function getVehicleImageUrl(
  brand: string,
  model: string,
  category?: string
): string {
  const key = `${brand}-${model}`;
  return (
    VEHICLE_IMAGE_MAP[key] ??
    (category ? CATEGORY_FALLBACKS[category] : undefined) ??
    DEFAULT_IMAGE
  );
}

/** Galerie détail : imageUrls en base, sinon dérivée du dossier public/vehicles. */
export function resolveVehicleImageGallery(
  brand: string,
  model: string,
  category?: string,
  imageUrl?: string | null,
  imageUrls?: string[] | null,
  max = 5,
): string[] {
  if (imageUrls && imageUrls.length > 0) {
    return imageUrls.slice(0, max).map((u) => vehicleImageDisplayUrl(u));
  }

  const primary = resolveVehicleImageUrl(brand, model, category, imageUrl);
  const key = `${brand}-${model}`;
  const slugs =
    GALLERY_BY_VEHICLE[key] ??
    (category ? CATEGORY_GALLERY[category] : undefined) ??
    DEFAULT_GALLERY;

  const urls = [primary, ...slugs.map(slugToLocalPath)];
  return [...new Set(urls)].slice(0, max);
}

export const fleetCarImages: Record<string, string> = {
  "Renault Clio": LOCAL("renault-clio"),
  "Toyota Corolla": LOCAL("toyota-corolla"),
  "Hyundai Tucson": LOCAL("hyundai-tucson"),
  "BMW X5": LOCAL("bmw-x5"),
  "Mercedes Classe E": LOCAL("mercedes-classe-e"),
  "Tesla Model 3": LOCAL("tesla-model-3"),
  "Kia Sportage": LOCAL("kia-sportage"),
  "Peugeot 208": LOCAL("peugeot-208"),
  "Porsche Cayenne": LOCAL("porsche-cayenne"),
};
