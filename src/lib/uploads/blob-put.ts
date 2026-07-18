import "server-only";

import { put, type PutBlobResult } from "@vercel/blob";
import {
  getBlobReadWriteToken,
  getBlobStoreId,
  resolveBlobAccess,
} from "@/lib/uploads/blob-storage";

export type BlobPutBody = Buffer | Blob | ArrayBuffer | File;

export function blobAuthOptions() {
  const token = getBlobReadWriteToken();
  const storeId = getBlobStoreId();
  if (token) {
    return { token, ...(storeId ? { storeId } : {}) };
  }
  if (storeId) {
    return { storeId };
  }
  return {};
}

function isBlobAccessError(error: unknown): boolean {
  return error instanceof Error && error.name === "BlobAccessError";
}

async function putOnce(
  pathname: string,
  body: BlobPutBody,
  access: "public" | "private",
  contentType: string,
): Promise<PutBlobResult> {
  return put(pathname, body, {
    access,
    contentType,
    addRandomSuffix: false,
    ...blobAuthOptions(),
  });
}

/**
 * Upload vers Vercel Blob. Préfère BLOB_READ_WRITE_TOKEN (plus fiable que l’OIDC seul).
 * En cas d’incompatibilité access/store, réessaie avec l’autre niveau d’accès.
 */
export async function putToVercelBlob(
  pathname: string,
  body: BlobPutBody,
  contentType: string,
): Promise<PutBlobResult> {
  const preferred = resolveBlobAccess();
  const fallback: "public" | "private" = preferred === "public" ? "private" : "public";

  try {
    return await putOnce(pathname, body, preferred, contentType);
  } catch (first) {
    if (!isBlobAccessError(first)) throw first;
    return putOnce(pathname, body, fallback, contentType);
  }
}

/** Photos véhicules : toujours public (affichables sans proxy). */
export async function putPublicVehiclePhotoBlob(
  pathname: string,
  body: BlobPutBody,
  contentType: string,
): Promise<PutBlobResult> {
  try {
    return await putOnce(pathname, body, "public", contentType);
  } catch (error) {
    if (isBlobAccessError(error)) {
      throw new Error(
        "Le store Vercel Blob doit être de type Public pour les photos véhicules (ou recréez un store Public).",
      );
    }
    throw error;
  }
}

export function formatBlobPutError(error: unknown): string {
  if (!(error instanceof Error)) {
    return "Échec Vercel Blob. Vérifiez BLOB_READ_WRITE_TOKEN (Production) et redéployez.";
  }

  switch (error.name) {
    case "BlobAccessError":
      return (
        "Store Blob : niveau d’accès incompatible. Créez un store Public sur Vercel, ou définissez BLOB_DEFAULT_ACCESS=private ou public selon le store, puis redéployez."
      );
    case "BlobStoreNotFoundError":
      return "Store Blob introuvable. Vérifiez BLOB_STORE_ID et le lien Storage → projet.";
    case "BlobClientTokenExpiredError":
      return "Token Blob expiré. Sur Vercel Production, ajoutez BLOB_READ_WRITE_TOKEN (Storage → Blob → Connect) et redéployez.";
    default:
      break;
  }

  const msg = error.message.toLowerCase();
  if (
    msg.includes("token") ||
    msg.includes("unauthorized") ||
    msg.includes("forbidden") ||
    msg.includes("authenticate")
  ) {
    return "Authentification Blob refusée : ajoutez BLOB_READ_WRITE_TOKEN dans les variables Production sur Vercel, puis redéployez.";
  }

  if (error.message.length > 0 && error.message.length < 200) {
    return `Échec Vercel Blob : ${error.message}`;
  }

  return "Échec Vercel Blob. Ajoutez BLOB_READ_WRITE_TOKEN en Production sur Vercel et redéployez.";
}
