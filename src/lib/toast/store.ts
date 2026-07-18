export type ToastVariant = "success" | "error" | "info" | "warning";

export type ToastItem = {
  id: string;
  variant: ToastVariant;
  message: string;
  duration: number;
};

const DEFAULT_DURATION: Record<ToastVariant, number> = {
  success: 4200,
  error: 6000,
  info: 4500,
  warning: 5000,
};

let toasts: ToastItem[] = [];
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeToasts(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getToastsSnapshot(): ToastItem[] {
  return toasts;
}

export function dismissToast(id: string) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

export function pushToast(input: {
  variant: ToastVariant;
  message: string;
  duration?: number;
}): string {
  const id =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `toast-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const duration = input.duration ?? DEFAULT_DURATION[input.variant];
  toasts = [...toasts, { id, variant: input.variant, message: input.message, duration }];
  emit();

  if (typeof window !== "undefined") {
    window.setTimeout(() => dismissToast(id), duration);
  }

  return id;
}
