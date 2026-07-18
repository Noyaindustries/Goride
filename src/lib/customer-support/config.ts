import type { SupportLocale, SupportMeta } from "@/lib/customer-support/types";
import { getSiteContact } from "@/lib/public/site-contact";

export const SUPPORT_LOCALES: SupportLocale[] = ["fr", "en", "es"];

export function isCustomerSupportEnabled(): boolean {
  const raw = process.env.CUSTOMER_SUPPORT_ENABLED;
  if (raw == null || raw === "") return true;
  return raw === "1" || raw.toLowerCase() === "true";
}

export function isSupportChatAiEnabled(): boolean {
  if (!isCustomerSupportEnabled()) return false;
  const raw = process.env.SUPPORT_CHAT_AI_ENABLED;
  if (raw == null || raw === "") return Boolean(process.env.OPENAI_API_KEY?.trim());
  return raw === "1" || raw.toLowerCase() === "true";
}

export function isSupportLiveChatEnabled(): boolean {
  if (!isCustomerSupportEnabled()) return false;
  const raw = process.env.SUPPORT_LIVE_CHAT_ENABLED;
  if (raw == null || raw === "") return true;
  return raw === "1" || raw.toLowerCase() === "true";
}

export async function getSupportPhone(): Promise<string> {
  const contact = await getSiteContact();
  return contact.phone;
}

export async function getSupportEmail(): Promise<string> {
  const contact = await getSiteContact();
  return contact.email;
}

export function phoneToTelUri(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  return `tel:${digits.startsWith("+") ? digits : `+${digits}`}`;
}

export function normalizeSupportLocale(raw: string | null | undefined): SupportLocale {
  if (raw === "en" || raw === "es") return raw;
  return "fr";
}

export async function getSupportMeta(): Promise<SupportMeta> {
  const phone = await getSupportPhone();
  const email = await getSupportEmail();
  return {
    enabled: isCustomerSupportEnabled(),
    phone24h: phone,
    phoneTelUri: phoneToTelUri(phone),
    email,
    chatAiEnabled: isSupportChatAiEnabled(),
    liveChatEnabled: isSupportLiveChatEnabled(),
    locales: SUPPORT_LOCALES,
    defaultLocale: "fr",
  };
}
