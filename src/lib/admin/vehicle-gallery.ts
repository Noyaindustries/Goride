import { isVehiclePhotoApiUrl } from "@/lib/fleet/vehicle-photo-url";
import { isPublicBlobStorageUrl } from "@/lib/uploads/blob-url";
import { resolveVehicleImageGallery } from "@/lib/vehicle-images";

const MAX_VEHICLE_PHOTOS = 8;

export function isAllowedVehicleImageUrl(url: string): boolean {
  const u = url.trim();
  if (!u || u.length > 2048) return false;
  if (u.startsWith("/vehicles/") && u.endsWith(".jpg")) return true;
  if (isVehiclePhotoApiUrl(u)) return true;
  if (isPublicBlobStorageUrl(u)) return true;
  return false;
}

export function parseVehicleImageUrls(value: unknown): string[] | { error: string } | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) {
    return { error: "Liste de photos invalide." };
  }

  const urls: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed) continue;
    if (!isAllowedVehicleImageUrl(trimmed)) {
      return { error: "Une ou plusieurs URLs de photo ne sont pas autorisées." };
    }
    if (!urls.includes(trimmed)) urls.push(trimmed);
  }

  if (urls.length > MAX_VEHICLE_PHOTOS) {
    return { error: `Maximum ${MAX_VEHICLE_PHOTOS} photos par véhicule.` };
  }

  return urls;
}

export function galleryForAdminVehicle(
  brand: string,
  model: string,
  category: string,
  imageUrls?: string[],
): string[] {
  if (imageUrls && imageUrls.length > 0) return imageUrls;
  return resolveVehicleImageGallery(brand, model, category);
}
