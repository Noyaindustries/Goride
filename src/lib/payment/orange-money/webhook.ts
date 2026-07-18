export type OrangeMoneyWebhookPayload = {
  txnid?: string;
  order_id?: string;
  status?: string;
  pay_token?: string;
  notif_token?: string;
};

export function parseOrangeMoneyWebhookPayload(rawBody: string): OrangeMoneyWebhookPayload | null {
  try {
    return JSON.parse(rawBody) as OrangeMoneyWebhookPayload;
  } catch {
    return null;
  }
}

export function extractStoredNotifToken(paymentReference: string | null | undefined): string | null {
  if (!paymentReference) return null;
  const marker = "|om-notif:";
  const idx = paymentReference.indexOf(marker);
  if (idx === -1) return null;
  return paymentReference.slice(idx + marker.length) || null;
}

export function verifyOrangeNotifToken(
  payload: OrangeMoneyWebhookPayload,
  storedReference: string | null | undefined,
): boolean {
  if (!payload.notif_token) return true;
  const stored = extractStoredNotifToken(storedReference);
  if (!stored) return true;
  return stored === payload.notif_token;
}
