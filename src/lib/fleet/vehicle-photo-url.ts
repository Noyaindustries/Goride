import { normalizeUploadRelative } from "@/lib/uploads/path";

const ADMIN_PREFIX = "admin/";

export function isVehiclePhotoStoragePath(relative: string): boolean {
  const normalized = normalizeUploadRelative(relative);
  if (!normalized) return false;
  const posix = normalized.replace(/\\/g, "/");
  return posix.startsWith(ADMIN_PREFIX) && !posix.includes("..");
}

export function isVehiclePhotoApiUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed.startsWith("/api/fleet/vehicle-photos?f=")) return false;
  try {
    const param = new URL(trimmed, "http://goride.local").searchParams.get("f");
    if (!param) return false;
    return isVehiclePhotoStoragePath(param);
  } catch {
    return false;
  }
}
