import type { ChatMessage } from "@/lib/customer-support/types";
import { normalizeSupportLocale } from "@/lib/customer-support/config";

const MAX_MESSAGES = 24;
const MAX_MESSAGE_CHARS = 4_000;
const MAX_THREAD_ID_LEN = 64;

export type SanitizedSupportChatBody = {
  locale: ReturnType<typeof normalizeSupportLocale>;
  messages: ChatMessage[];
  mode: "ai" | "live_queue";
  threadId?: string;
};

export function sanitizeSupportChatBody(
  body: unknown,
): { ok: true; data: SanitizedSupportChatBody } | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Corps de requête invalide." };
  }

  const raw = body as Record<string, unknown>;
  const locale = normalizeSupportLocale(
    typeof raw.locale === "string" ? raw.locale : undefined,
  );
  const mode = raw.mode === "live_queue" ? "live_queue" : "ai";

  if (!Array.isArray(raw.messages)) {
    return { ok: false, error: "Messages invalides." };
  }
  if (raw.messages.length > MAX_MESSAGES) {
    return { ok: false, error: "Trop de messages." };
  }

  const messages: ChatMessage[] = [];
  for (const item of raw.messages) {
    if (!item || typeof item !== "object") continue;
    const m = item as Record<string, unknown>;
    const role = m.role;
    if (role !== "user" && role !== "assistant" && role !== "system") continue;
    const content = typeof m.content === "string" ? m.content.slice(0, MAX_MESSAGE_CHARS) : "";
    messages.push({
      role,
      content,
      at: typeof m.at === "string" ? m.at.slice(0, 40) : undefined,
    });
  }

  let threadId: string | undefined;
  if (typeof raw.threadId === "string" && raw.threadId.trim()) {
    const t = raw.threadId.trim();
    if (t.length > MAX_THREAD_ID_LEN) {
      return { ok: false, error: "Identifiant de fil invalide." };
    }
    threadId = t;
  }

  return { ok: true, data: { locale, messages, mode, threadId } };
}
