import { toast } from "@/lib/toast";

export function errorMessage(error: unknown, fallback = "Erreur"): string {
  return error instanceof Error ? error.message : fallback;
}

/** Toast d'erreur + message retourné (utile pour setState local). */
export function toastOnError(error: unknown, fallback = "Erreur"): string {
  const message = errorMessage(error, fallback);
  toast.error(message);
  return message;
}

export function toastOnSuccess(message: string): void {
  toast.success(message);
}

export async function readApiError(res: Response, fallback?: string): Promise<string> {
  const body = (await res.json().catch(() => ({}))) as {
    error?: string;
    message?: string;
  };
  return body.error ?? body.message ?? fallback ?? `Erreur HTTP ${res.status}`;
}

/** Affiche un toast selon le statut HTTP ; retourne true si OK. */
export async function notifyApiResponse(
  res: Response,
  options?: { successMessage?: string; errorMessage?: string },
): Promise<boolean> {
  if (res.ok) {
    if (options?.successMessage) toast.success(options.successMessage);
    return true;
  }
  const message = options?.errorMessage ?? (await readApiError(res));
  toast.error(message);
  return false;
}
