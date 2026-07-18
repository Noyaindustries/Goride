/** Erreur de configuration stockage (Vercel Blob manquant, etc.). */
export class PhotoStorageConfigError extends Error {
  readonly name = "PhotoStorageConfigError";

  constructor(message: string) {
    super(message);
  }
}

export function isPhotoStorageConfigError(error: unknown): error is PhotoStorageConfigError {
  return error instanceof PhotoStorageConfigError;
}

export function isVercelDeployment(): boolean {
  return Boolean(process.env.VERCEL?.trim());
}
