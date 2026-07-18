export type ApiFetchOptions = RequestInit & {
  /** Ne pas afficher de toast en cas d'erreur */
  silent?: boolean;
  /** Toast de succès après réponse OK */
  successMessage?: string;
};

export async function apiFetch<T>(
  path: string,
  options?: ApiFetchOptions,
): Promise<T> {
  const { silent, successMessage, ...init } = options ?? {};
  const res = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const message =
      (body as { error?: string }).error ?? `Erreur HTTP ${res.status}`;
    if (!silent && typeof window !== "undefined") {
      const { toast } = await import("@/lib/toast");
      toast.error(message);
    }
    throw new Error(message);
  }

  if (successMessage && typeof window !== "undefined") {
    const { toast } = await import("@/lib/toast");
    toast.success(successMessage);
  }

  return res.json() as Promise<T>;
}
