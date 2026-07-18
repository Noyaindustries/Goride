import type { NextRequest } from "next/server";
import { timingSafeStringEqual } from "@/lib/security/timing-safe";

const MIN_SECRET_LENGTH = 32;

export function paymentWebhookSecret(): string | null {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET?.trim();
  if (!secret || secret.length < MIN_SECRET_LENGTH) return null;
  if (/^(change-?me|secret|test|password|dev)$/i.test(secret)) return null;
  return secret;
}

export function isAuthorizedPaymentWebhook(request: NextRequest): boolean {
  const expected = paymentWebhookSecret();
  if (!expected) return false;
  const provided = request.headers.get("x-webhook-secret");
  if (!provided) return false;
  return timingSafeStringEqual(provided, expected);
}
