import { toE164 } from "@/lib/sms/phone-format";

export type TwilioConfig = {
  accountSid: string;
  authToken: string;
  fromNumber?: string;
  messagingServiceSid?: string;
};

export function getTwilioConfig(): TwilioConfig | null {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN ?? process.env.SMS_PROVIDER_API_KEY;
  const fromNumber = process.env.TWILIO_PHONE_NUMBER;
  const messagingServiceSid = process.env.TWILIO_MESSAGING_SERVICE_SID;

  if (!accountSid || !authToken) return null;
  if (!fromNumber && !messagingServiceSid) return null;

  return { accountSid, authToken, fromNumber, messagingServiceSid };
}

export function isTwilioConfigured(): boolean {
  return getTwilioConfig() !== null;
}

export async function sendTwilioSms(to: string, body: string): Promise<void> {
  const config = getTwilioConfig();
  if (!config) {
    throw new Error(
      "Twilio non configuré : définissez TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN et TWILIO_PHONE_NUMBER (ou TWILIO_MESSAGING_SERVICE_SID).",
    );
  }

  const e164 = toE164(to);
  const params = new URLSearchParams({ To: e164, Body: body });
  if (config.messagingServiceSid) {
    params.set("MessagingServiceSid", config.messagingServiceSid);
  } else if (config.fromNumber) {
    params.set("From", config.fromNumber);
  }

  const url = `https://api.twilio.com/2010-04-01/Accounts/${config.accountSid}/Messages.json`;
  const auth = Buffer.from(`${config.accountSid}:${config.authToken}`).toString("base64");

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  });

  if (!res.ok) {
    const detail = await res.text();
    console.error("[twilio]", res.status, detail);
    throw new Error("Envoi SMS impossible. Vérifiez le numéro et la configuration Twilio.");
  }
}

export function buildOtpSmsBody(code: string): string {
  const app = process.env.SMS_SENDER_NAME ?? "GoRide";
  return `${app} : votre code de connexion est ${code}. Valable 10 minutes. Ne le partagez pas.`;
}
