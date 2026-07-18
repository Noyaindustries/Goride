import "server-only";

import {
  hasBlobReadWriteToken,
  hasBlobStorageForUpload,
  hasBlobStoreId,
} from "@/lib/uploads/blob-storage";
import { isVercelDeployment } from "@/lib/uploads/photo-storage-errors";

export type AdminPhotoStorageStatus = {
  ready: boolean;
  blobConfigured: boolean;
  blobStoreLinked: boolean;
  blobTokenPresent: boolean;
  onVercel: boolean;
  hint: string | null;
};

export function getAdminPhotoStorageStatus(): AdminPhotoStorageStatus {
  const blobTokenPresent = hasBlobReadWriteToken();
  const blobStoreLinked = hasBlobStoreId();
  const onVercel = isVercelDeployment();
  const blobConfigured = hasBlobStorageForUpload();
  const ready = blobConfigured || !onVercel;

  return {
    ready,
    blobConfigured,
    blobStoreLinked,
    blobTokenPresent,
    onVercel,
    hint: ready
      ? null
      : onVercel
        ? "Liez un store Vercel Blob au projet (BLOB_STORE_ID ou BLOB_READ_WRITE_TOKEN), puis redéployez."
        : "Ajoutez BLOB_READ_WRITE_TOKEN dans .env.local, ou liez un store Blob et utilisez `vercel env pull`.",
  };
}
