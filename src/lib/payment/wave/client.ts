import { createHmac } from "crypto";
import {
  getWaveApiKey,
  getWaveSigningSecret,
  WAVE_API_BASE,
} from "@/lib/payment/wave/config";

export type WaveCheckoutSession = {
  id: string;
  amount: string;
  currency: string;
  checkout_status: string;
  payment_status: string;
  wave_launch_url: string;
  client_reference?: string | null;
  transaction_id?: string | null;
  when_expires?: string;
};

type CreateWaveSessionParams = {
  amount: number;
  currency: string;
  clientReference: string;
  successUrl: string;
  errorUrl: string;
  restrictPayerMobile?: string;
};

function formatWaveAmount(amount: number, currency: string): string {
  if (currency === "XOF" || currency === "XAF") {
    return String(Math.max(1, Math.round(amount)));
  }
  return amount.toFixed(2);
}

function waveHeaders(body: string): Record<string, string> {
  const apiKey = getWaveApiKey();
  if (!apiKey) {
    throw new Error("WAVE_API_KEY non configurée.");
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };

  const signingSecret = getWaveSigningSecret();
  if (signingSecret) {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const signature = createHmac("sha256", signingSecret)
      .update(timestamp + body)
      .digest("hex");
    headers["Wave-Signature"] = `t=${timestamp},v1=${signature}`;
  }

  return headers;
}

async function waveFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const body = typeof init?.body === "string" ? init.body : "";
  const response = await fetch(`${WAVE_API_BASE}${path}`, {
    ...init,
    headers: {
      ...waveHeaders(body),
      ...(init?.headers ?? {}),
    },
  });

  const data = (await response.json().catch(() => ({}))) as T & {
    error?: { message?: string; code?: string };
  };

  if (!response.ok) {
    const message =
      data.error?.message ??
      (typeof data === "object" && data && "message" in data
        ? String((data as { message?: string }).message)
        : `Erreur Wave HTTP ${response.status}`);
    throw new Error(message);
  }

  return data;
}

export async function createWaveCheckoutSession(
  params: CreateWaveSessionParams,
): Promise<WaveCheckoutSession> {
  const payload = {
    amount: formatWaveAmount(params.amount, params.currency),
    currency: params.currency,
    client_reference: params.clientReference,
    success_url: params.successUrl,
    error_url: params.errorUrl,
    ...(params.restrictPayerMobile
      ? { restrict_payer_mobile: params.restrictPayerMobile }
      : {}),
  };

  const body = JSON.stringify(payload);
  return waveFetch<WaveCheckoutSession>("/v1/checkout/sessions", {
    method: "POST",
    body,
  });
}

export async function getWaveCheckoutSession(sessionId: string): Promise<WaveCheckoutSession> {
  return waveFetch<WaveCheckoutSession>(`/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
    method: "GET",
  });
}
