import type { NextRequest } from "next/server";
import { checkRateLimitDistributed, rateLimitKey, RATE_LIMITS } from "@/lib/security/rate-limit";

export type RateLimitDeny = { retryAfterSec: number };

export async function rateLimitForProxyRequest(
  request: NextRequest,
  ip: string | undefined,
): Promise<RateLimitDeny | null> {
  const { pathname } = request.nextUrl;
  const method = request.method.toUpperCase();

  const rules: Array<{ match: boolean; prefix: string; policy: (typeof RATE_LIMITS)[keyof typeof RATE_LIMITS] }> = [
    { match: pathname.startsWith("/api/auth/login"), prefix: "auth-login", policy: RATE_LIMITS.authLogin },
    { match: pathname.startsWith("/api/auth/register"), prefix: "auth-register", policy: RATE_LIMITS.authRegister },
    { match: pathname.startsWith("/api/auth/phone"), prefix: "auth-phone", policy: RATE_LIMITS.authPhone },
    {
      match: pathname.startsWith("/api/auth/password-reset"),
      prefix: "auth-pwd-reset",
      policy: RATE_LIMITS.authPasswordReset,
    },
    { match: pathname.startsWith("/api/checkin/unlock"), prefix: "checkin-unlock", policy: RATE_LIMITS.checkinUnlock },
    {
      match:
        method === "POST" &&
        (pathname === "/api/contact" || pathname.startsWith("/api/contact/")),
      prefix: "contact-post",
      policy: RATE_LIMITS.contactPost,
    },
    {
      match: pathname === "/api/search" || pathname.startsWith("/api/search/"),
      prefix: "search",
      policy: RATE_LIMITS.search,
    },
    {
      match: pathname === "/api/promotions/validate",
      prefix: "promo-validate",
      policy: RATE_LIMITS.promoValidate,
    },
    {
      match: pathname === "/api/search/image",
      prefix: "search-image",
      policy: RATE_LIMITS.searchImage,
    },
    {
      match: pathname === "/api/calendar/stream",
      prefix: "calendar-stream",
      policy: RATE_LIMITS.calendarStream,
    },
    {
      match: pathname === "/api/bookings" && method === "PATCH",
      prefix: "payment-webhook",
      policy: RATE_LIMITS.paymentWebhook,
    },
    {
      match: pathname === "/api/support/chat" && method === "POST",
      prefix: "support-chat",
      policy: RATE_LIMITS.supportChat,
    },
    {
      match:
        (pathname === "/api/checkin/media" || pathname === "/api/checkout/media") &&
        method === "GET",
      prefix: "booking-media",
      policy: RATE_LIMITS.bookingMedia,
    },
    {
      match: pathname.startsWith("/api/host") && method !== "GET" && method !== "HEAD",
      prefix: "host-mutation",
      policy: RATE_LIMITS.hostMutation,
    },
    {
      match: pathname.startsWith("/api/admin") && method !== "GET" && method !== "HEAD",
      prefix: "admin-mutation",
      policy: RATE_LIMITS.adminMutation,
    },
    {
      match:
        pathname.startsWith("/api") &&
        method !== "GET" &&
        method !== "HEAD" &&
        !pathname.startsWith("/api/auth/login") &&
        !pathname.startsWith("/api/auth/register") &&
        !pathname.startsWith("/api/stripe/webhook") &&
        !pathname.startsWith("/api/webhooks/wave") &&
        !pathname.startsWith("/api/webhooks/orange-money") &&
        !(pathname === "/api/bookings" && method === "PATCH"),
      prefix: "api-mutation-global",
      policy: RATE_LIMITS.apiMutationGlobal,
    },
  ];

  for (const rule of rules) {
    if (!rule.match) continue;
    const rl = await checkRateLimitDistributed(rateLimitKey(rule.prefix, ip), rule.policy);
    if (!rl.allowed) return { retryAfterSec: rl.retryAfterSec };
  }

  return null;
}
