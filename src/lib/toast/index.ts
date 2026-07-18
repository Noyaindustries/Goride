import { dismissToast, pushToast, type ToastVariant } from "./store";

export type { ToastItem, ToastVariant } from "./store";

export const toast = {
  success(message: string, duration?: number) {
    return pushToast({ variant: "success", message, duration });
  },
  error(message: string, duration?: number) {
    return pushToast({ variant: "error", message, duration });
  },
  info(message: string, duration?: number) {
    return pushToast({ variant: "info", message, duration });
  },
  warning(message: string, duration?: number) {
    return pushToast({ variant: "warning", message, duration });
  },
  dismiss: dismissToast,
};
