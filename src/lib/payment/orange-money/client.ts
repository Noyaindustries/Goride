import {
  getOrangeClientId,
  getOrangeClientSecret,
  getOrangeMerchantKey,
  getOrangeWebpayEnv,
  ORANGE_API_BASE,
  orangeWebpayApiPath,
} from "@/lib/payment/orange-money/config";

export type OrangeWebPaymentResponse = {
  status: number;
  message: string;
  pay_token: string;
  payment_url: string;
  notif_token?: string;
};

export type OrangeTransactionStatusResponse = {
  status: "INITIATED" | "PENDING" | "EXPIRED" | "SUCCESS" | "FAILED" | string;
  order_id?: string;
  txnid?: string;
};

type TokenCache = { value: string; expiresAt: number };
let tokenCache: TokenCache | null = null;

async function getAccessToken(): Promise<string> {
  const now = Date.now();
  if (tokenCache && tokenCache.expiresAt > now + 60_000) {
    return tokenCache.value;
  }

  const clientId = getOrangeClientId();
  const clientSecret = getOrangeClientSecret();
  if (!clientId || !clientSecret) {
    throw new Error("ORANGE_MONEY_CLIENT_ID / ORANGE_MONEY_CLIENT_SECRET non configurés.");
  }

  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const response = await fetch(`${ORANGE_API_BASE}/oauth/v3/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      Accept: "application/json",
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  const data = (await response.json().catch(() => ({}))) as {
    access_token?: string;
    expires_in?: number;
    error?: string;
    error_description?: string;
  };

  if (!response.ok || !data.access_token) {
    const message = data.error_description ?? data.error ?? `Erreur OAuth Orange HTTP ${response.status}`;
    throw new Error(message);
  }

  const ttlMs = (data.expires_in ?? 3600) * 1000;
  tokenCache = { value: data.access_token, expiresAt: now + ttlMs };
  return data.access_token;
}

async function orangeFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await getAccessToken();
  const response = await fetch(`${ORANGE_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const data = (await response.json().catch(() => ({}))) as T & {
    message?: string;
    error?: string;
  };

  if (!response.ok) {
    const message =
      data.message ??
      data.error ??
      (typeof data === "object" && data && "description" in data
        ? String((data as { description?: string }).description)
        : `Erreur Orange HTTP ${response.status}`);
    throw new Error(message);
  }

  return data;
}

export type CreateOrangeWebPaymentParams = {
  orderId: string;
  amount: number;
  currency: string;
  returnUrl: string;
  cancelUrl: string;
  notifUrl: string;
  reference: string;
};

export async function createOrangeWebPayment(
  params: CreateOrangeWebPaymentParams,
): Promise<OrangeWebPaymentResponse> {
  const merchantKey = getOrangeMerchantKey();
  if (!merchantKey) {
    throw new Error("ORANGE_MONEY_MERCHANT_KEY non configuré.");
  }

  const payload = {
    merchant_key: merchantKey,
    currency: params.currency,
    order_id: params.orderId,
    amount: Math.max(1, Math.round(params.amount)),
    return_url: params.returnUrl,
    cancel_url: params.cancelUrl,
    notif_url: params.notifUrl,
    lang: "fr",
    reference: params.reference,
  };

  return orangeFetch<OrangeWebPaymentResponse>(`${orangeWebpayApiPath()}/webpayment`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getOrangeTransactionStatus(params: {
  orderId: string;
  amount: number;
  payToken: string;
}): Promise<OrangeTransactionStatusResponse> {
  return orangeFetch<OrangeTransactionStatusResponse>(`${orangeWebpayApiPath()}/transactionstatus`, {
    method: "POST",
    body: JSON.stringify({
      order_id: params.orderId,
      amount: Math.max(1, Math.round(params.amount)),
      pay_token: params.payToken,
    }),
  });
}

export function isOrangeSandbox(): boolean {
  return getOrangeWebpayEnv() === "dev";
}
