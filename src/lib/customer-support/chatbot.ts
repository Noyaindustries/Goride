import { isSupportChatAiEnabled } from "@/lib/customer-support/config";
import { faqContextForChat, searchFaq } from "@/lib/customer-support/faq-search";
import { getUiCopy } from "@/lib/customer-support/ui-labels";
import type { ChatMessage, SupportLocale } from "@/lib/customer-support/types";

const LOCALE_NAMES: Record<SupportLocale, string> = {
  fr: "French",
  en: "English",
  es: "Spanish",
};

function fallbackReply(locale: SupportLocale, userText: string): string {
  const hits = searchFaq(locale, userText, 1);
  const copy = getUiCopy(locale);
  if (hits[0]) {
    return hits[0].answer;
  }
  if (locale === "en") {
    return `I couldn't find a precise answer. Browse the FAQ tab or call our 24/7 line. (${copy.phoneCall})`;
  }
  if (locale === "es") {
    return `No encontré una respuesta exacta. Consulte la pestaña FAQ o llame a nuestra línea 24/7.`;
  }
  return `Je n'ai pas trouvé de réponse précise. Consultez l'onglet FAQ ou appelez notre ligne 24/7.`;
}

export async function generateSupportChatReply(params: {
  locale: SupportLocale;
  messages: ChatMessage[];
  mode: "ai" | "live_queue";
}): Promise<{ reply: string; source: "ai" | "faq" | "live" }> {
  if (params.mode === "live_queue") {
    return { reply: getUiCopy(params.locale).chatHandoffDone, source: "live" };
  }

  const lastUser = [...params.messages].reverse().find((m) => m.role === "user");
  const userText = lastUser?.content?.trim() ?? "";
  if (!userText) {
    return {
      reply:
        params.locale === "en"
          ? "How can I help you with your GoRide rental?"
          : params.locale === "es"
            ? "¿En qué puedo ayudarle con su alquiler GoRide?"
            : "Comment puis-je vous aider pour votre location GoRide ?",
      source: "faq",
    };
  }

  const faqOnly = searchFaq(params.locale, userText, 1);
  if (faqOnly[0]?.score >= 4 && !isSupportChatAiEnabled()) {
    return { reply: faqOnly[0].answer, source: "faq" };
  }

  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key || !isSupportChatAiEnabled()) {
    return { reply: fallbackReply(params.locale, userText), source: "faq" };
  }

  const faqContext = faqContextForChat(params.locale, userText);
  const system = `You are GoRide customer support assistant. Reply in ${LOCALE_NAMES[params.locale]} only.
Be concise, friendly, professional. Topics: car rental bookings, pickup, payment, insurance, roadside assistance, returns.
If unsure, suggest FAQ or 24/7 phone support. Never invent prices or legal commitments.
${faqContext ? `\nRelevant FAQ excerpts:\n${faqContext}` : ""}`;

  const apiMessages = [
    { role: "system" as const, content: system },
    ...params.messages
      .filter((m) => m.role === "user" || m.role === "assistant")
      .slice(-10)
      .map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
  ];

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model:
          process.env.SUPPORT_OPENAI_MODEL ??
          process.env.CHECKOUT_OPENAI_MODEL ??
          process.env.IDENTITY_OPENAI_MODEL ??
          "gpt-4o-mini",
        max_tokens: 450,
        temperature: 0.4,
        messages: apiMessages,
      }),
    });

    if (!res.ok) {
      return { reply: fallbackReply(params.locale, userText), source: "faq" };
    }

    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const reply = json.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      return { reply: fallbackReply(params.locale, userText), source: "faq" };
    }
    return { reply, source: "ai" };
  } catch {
    return { reply: fallbackReply(params.locale, userText), source: "faq" };
  }
}
