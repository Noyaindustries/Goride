export function webAuthnRpId(): string {
  const fromEnv = process.env.WEBAUTHN_RP_ID;
  if (fromEnv) return fromEnv;
  try {
    return new URL(process.env.SITE_URL ?? "http://localhost:3000").hostname;
  } catch {
    return "localhost";
  }
}

export function webAuthnOrigin(): string {
  return process.env.SITE_URL ?? "http://localhost:3000";
}

export const WEBAUTHN_RP_NAME = "GoRide";
