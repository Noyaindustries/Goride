import { createHmac, timingSafeEqual } from "crypto";
import { getWaveWebhookSecret } from "@/lib/payment/wave/config";

export type WaveWebhookEvent = {
  id: string;
  type: string;
  data: {
    id: string;
    amount: string;
    currency: string;
    checkout_status: string;
    payment_status: string;
    client_reference?: string | null;
    transaction_id?: string | null;
  };
};

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function verifyWaveWebhookSignature(rawBody: string, waveSignature: string | null): boolean {
  const secret = getWaveWebhookSecret();
  if (!secret || !waveSignature) return false;

  const parts = waveSignature.split(",");
  const timestampPart = parts.find((p) => p.startsWith("t="));
  if (!timestampPart) return false;

  const timestamp = Number.parseInt(timestampPart.slice(2), 10);
  if (!Number.isFinite(timestamp)) return false;

  const now = Math.floor(Date.now() / 1000);
  if (timestamp < now - 300 || timestamp > now + 30) {
    return false;
  }

  const expected = createHmac("sha256", secret)
    .update(`${timestamp}${rawBody}`)
    .digest("hex");

  const signatures = parts
    .filter((p) => p.startsWith("v1="))
    .map((p) => p.slice(3));

  return signatures.some((sig) => safeEqual(sig, expected));
}

export function verifyWaveWebhookBearer(authHeader: string | null): boolean {
  const secret = getWaveWebhookSecret();
  if (!secret || !authHeader?.startsWith("Bearer ")) return false;
  return safeEqual(authHeader.slice(7).trim(), secret);
}

export function parseWaveWebhookEvent(rawBody: string): WaveWebhookEvent | null {
  try {
    return JSON.parse(rawBody) as WaveWebhookEvent;
  } catch {
    return null;
  }
}
