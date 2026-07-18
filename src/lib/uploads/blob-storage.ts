import "server-only";

import { isVercelDeployment } from "@/lib/uploads/photo-storage-errors";

/** Token statique (local ou hors Vercel). */
export function getBlobReadWriteToken(): string | undefined {
  return process.env.BLOB_READ_WRITE_TOKEN?.trim() || undefined;
}

export function hasBlobReadWriteToken(): boolean {
  return Boolean(getBlobReadWriteToken());
}

/** Store Blob lié au projet (id injecté par Vercel Storage). */
export function getBlobStoreId(): string | undefined {
  return process.env.BLOB_STORE_ID?.trim() || undefined;
}

export function hasBlobStoreId(): boolean {
  return Boolean(getBlobStoreId());
}

/** Aligné sur le type de store Vercel (public ou private). Défaut : public. */
export function resolveBlobAccess(): "public" | "private" {
  const raw = process.env.BLOB_DEFAULT_ACCESS?.trim().toLowerCase();
  return raw === "private" ? "private" : "public";
}

/**
 * Upload serveur possible : token explicite ou store + déploiement Vercel (OIDC).
 * @see https://vercel.com/docs/vercel-blob/using-blob-sdk#authentication
 */
export function hasBlobStorageForUpload(): boolean {
  if (hasBlobReadWriteToken()) return true;
  return isVercelDeployment() && hasBlobStoreId();
}
