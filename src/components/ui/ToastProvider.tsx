"use client";

import { useSyncExternalStore } from "react";
import { dismissToast, getToastsSnapshot, subscribeToasts } from "@/lib/toast/store";

const ICONS: Record<string, string> = {
  success: "fa-circle-check",
  error: "fa-circle-xmark",
  info: "fa-circle-info",
  warning: "fa-triangle-exclamation",
};

export function ToastProvider() {
  const toasts = useSyncExternalStore(subscribeToasts, getToastsSnapshot, getToastsSnapshot);

  if (toasts.length === 0) return null;

  return (
    <div
      className="toast-viewport"
      role="region"
      aria-live="polite"
      aria-label="Notifications"
    >
      {toasts.map((item) => (
        <div
          key={item.id}
          className={`toast toast--${item.variant}`}
          role="status"
        >
          <span className="toast-icon" aria-hidden>
            <i className={`fas ${ICONS[item.variant] ?? ICONS.info}`} />
          </span>
          <p className="toast-message">{item.message}</p>
          <button
            type="button"
            className="toast-close"
            aria-label="Fermer la notification"
            onClick={() => dismissToast(item.id)}
          >
            <i className="fas fa-xmark" aria-hidden />
          </button>
        </div>
      ))}
    </div>
  );
}
