import { CATEGORY_FALLBACKS } from "@/lib/vehicle-images";

/** Images de villes (Unsplash — domaine autorisé dans next.config). */
const CITY_IMAGES: Record<string, string> = {
  abidjan:
    "https://images.unsplash.com/photo-1599423206820-425188fba004?auto=format&fit=crop&w=900&q=80",
  "abidjan plateau":
    "https://images.unsplash.com/photo-1599423206820-425188fba004?auto=format&fit=crop&w=900&q=80",
  cocody:
    "https://images.unsplash.com/photo-1599423206820-425188fba004?auto=format&fit=crop&w=900&q=80",
  bouake:
    "https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?auto=format&fit=crop&w=900&q=80",
  bouaké:
    "https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?auto=format&fit=crop&w=900&q=80",
  yamoussoukro:
    "https://images.unsplash.com/photo-1569263979104-865ab7cd8daa?auto=format&fit=crop&w=900&q=80",
  "san-pedro":
    "https://images.unsplash.com/photo-1559827260-dc66d52bef19?auto=format&fit=crop&w=900&q=80",
  "san pédro":
    "https://images.unsplash.com/photo-1559827260-dc66d52bef19?auto=format&fit=crop&w=900&q=80",
  korhogo:
    "https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?auto=format&fit=crop&w=900&q=80",
  daloa:
    "https://images.unsplash.com/photo-1489392191929-5c2e028c5c2e?auto=format&fit=crop&w=900&q=80",
  man:
    "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=900&q=80",
  gagnoa:
    "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=900&q=80",
};

const DEFAULT_CITY_IMAGE =
  "https://images.unsplash.com/photo-1599423206820-425188fba004?auto=format&fit=crop&w=900&q=80";

function normalizeKey(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();
}

export function getCityImageUrl(city: string, fallback?: string | null): string {
  if (fallback) return fallback;
  return CITY_IMAGES[normalizeKey(city)] ?? DEFAULT_CITY_IMAGE;
}

export function getCategoryImageUrl(category: string, fallback?: string | null): string {
  if (fallback) return fallback;
  return CATEGORY_FALLBACKS[category] ?? CATEGORY_FALLBACKS.suv;
}
