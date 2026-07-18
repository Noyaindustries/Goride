import type { ChatMessage, SupportLocale } from "@/lib/customer-support/types";

const STORAGE_PREFIX = "goride_support_chat_v1";
const THREAD_STORAGE_PREFIX = "goride_support_thread_v1";

export function loadChatThreadId(locale: SupportLocale): string | null {
  if (typeof window === "undefined") return null;
  try {
    return sessionStorage.getItem(`${THREAD_STORAGE_PREFIX}_${locale}`);
  } catch {
    return null;
  }
}

export function saveChatThreadId(locale: SupportLocale, threadId: string): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(`${THREAD_STORAGE_PREFIX}_${locale}`, threadId);
  } catch {
    /* ignore */
  }
}

export function clearChatThreadId(locale: SupportLocale): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(`${THREAD_STORAGE_PREFIX}_${locale}`);
  } catch {
    /* ignore */
  }
}

function storageKey(locale: SupportLocale): string {
  return `${STORAGE_PREFIX}_${locale}`;
}

export function loadChatMessages(locale: SupportLocale): ChatMessage[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(storageKey(locale));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;
    return parsed.filter(
      (m): m is ChatMessage =>
        m != null &&
        typeof m === "object" &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string",
    );
  } catch {
    return null;
  }
}

export function saveChatMessages(locale: SupportLocale, messages: ChatMessage[]): void {
  if (typeof window === "undefined") return;
  try {
    const trimmed = messages.slice(-40);
    sessionStorage.setItem(storageKey(locale), JSON.stringify(trimmed));
  } catch {
    /* quota / private mode */
  }
}

export function clearChatMessages(locale: SupportLocale): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(storageKey(locale));
    sessionStorage.removeItem(`${THREAD_STORAGE_PREFIX}_${locale}`);
  } catch {
    /* ignore */
  }
}
