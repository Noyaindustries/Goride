import { getFaqArticle } from "@/lib/customer-support/knowledge-base";
import type { SupportLocale } from "@/lib/customer-support/types";

/** FAQ articles surfaced as one-tap prompts in the chat widget. */
const CHAT_SUGGESTION_IDS = [
  "book-how",
  "pay-deposit",
  "pickup-docs",
  "book-modify",
  "roadside-sos",
] as const;

export type ChatSuggestion = {
  id: string;
  label: string;
  message: string;
};

export function getChatSuggestions(locale: SupportLocale): ChatSuggestion[] {
  return CHAT_SUGGESTION_IDS.flatMap((id) => {
    const article = getFaqArticle(id);
    if (!article) return [];
    return [
      {
        id,
        label: article.question[locale],
        message: article.question[locale],
      },
    ];
  });
}
