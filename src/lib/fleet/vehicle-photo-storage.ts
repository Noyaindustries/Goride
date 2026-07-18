import "server-only";

import { randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { isVehiclePhotoStoragePath } from "@/lib/fleet/vehicle-photo-url";
import { formatBlobPutError, putPublicVehiclePhotoBlob } from "@/lib/uploads/blob-put";
import { hasBlobStorageForUpload } from "@/lib/uploads/blob-storage";
import { assertImageBuffer, type DetectedImageMime } from "@/lib/uploads/image-bytes";
import {
  isVercelDeployment,
  PhotoStorageConfigError,
} from "@/lib/uploads/photo-storage-errors";
import { resolvePathUnderRoot } from "@/lib/uploads/path-security";
import { resolveUploadRoot, underUploadRoot } from "@/lib/uploads/path";

export { isVehiclePhotoApiUrl, isVehiclePhotoStoragePath } from "@/lib/fleet/vehicle-photo-url";

const DEFAULT_VEHICLE_PHOTO_DIR = "data/vehicle-photos";
export const MAX_VEHICLE_PHOTO_BYTES = 6 * 1024 * 1024;

export function vehiclePhotoUploadRoot(): string {
  return resolveUploadRoot(process.env.VEHICLE_PHOTO_UPLOAD_DIR, DEFAULT_VEHICLE_PHOTO_DIR);
}

export function vehiclePhotoPublicUrl(relativePath: string): string {
  const rel = relativePath.replace(/\\/g, "/");
  return `/api/fleet/vehicle-photos?f=${encodeURIComponent(rel)}`;
}

export function resolveVehiclePhotoPath(relative: string): string | null {
  if (!isVehiclePhotoStoragePath(relative)) return null;
  return resolvePathUnderRoot(vehiclePhotoUploadRoot(), relative);
}

export async function saveAdminVehiclePhoto(
  buffer: Buffer,
  declaredMime?: string,
): Promise<string> {
  const mime: DetectedImageMime = assertImageBuffer(buffer, declaredMime);

  if (buffer.length > MAX_VEHICLE_PHOTO_BYTES) {
    throw new Error("Chaque photo doit faire moins de 6 Mo.");
  }

  const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";

  if (hasBlobStorageForUpload()) {
    try {
      const blob = await putPublicVehiclePhotoBlob(
        `vehicle-photos/admin/${randomUUID()}.${ext}`,
        buffer,
        mime,
      );
      return blob.url;
    } catch (error) {
      if (isVercelDeployment()) {
        throw new PhotoStorageConfigError(formatBlobPutError(error));
      }
      /* En local : token Blob invalide ou store absent → stockage disque. */
    }
  }

  if (isVercelDeployment()) {
    throw new PhotoStorageConfigError(
      "Stockage photos indisponible : liez un store Vercel Blob au projet (variables BLOB_STORE_ID ou BLOB_READ_WRITE_TOKEN), puis redéployez.",
    );
  }

  const rel = path.join("admin", `${randomUUID()}.${ext}`).replace(/\\/g, "/");
  const full = underUploadRoot(vehiclePhotoUploadRoot(), rel);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, buffer);
  return vehiclePhotoPublicUrl(rel);
}
