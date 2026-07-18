export type SupportLocale = "fr" | "en" | "es";

export type SupportChannel = "chat_ai" | "chat_live" | "phone" | "faq";

export type ChatMessageRole = "user" | "assistant" | "system";

export type ChatMessage = {
  role: ChatMessageRole;
  content: string;
  at?: string;
};

export type FaqHit = {
  id: string;
  categoryId: string;
  question: string;
  answer: string;
  score: number;
};

export type SupportMeta = {
  enabled: boolean;
  phone24h: string;
  phoneTelUri: string;
  email: string;
  chatAiEnabled: boolean;
  liveChatEnabled: boolean;
  locales: SupportLocale[];
  defaultLocale: SupportLocale;
};
