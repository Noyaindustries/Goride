export const COOKIE_CONSENT_KEY = "goride_cookie_consent_v1";

export type CookieConsentState = {
  essential: true;
  analytics: boolean;
  marketing: boolean;
  decidedAt: string;
};

export function readCookieConsent(): CookieConsentState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CookieConsentState;
  } catch {
    return null;
  }
}

export function writeCookieConsent(state: Omit<CookieConsentState, "decidedAt">): CookieConsentState {
  const full: CookieConsentState = { ...state, essential: true, decidedAt: new Date().toISOString() };
  localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(full));
  window.dispatchEvent(new Event("goride-cookie-consent-change"));
  return full;
}

export function hasCookieConsentDecision(): boolean {
  return readCookieConsent() !== null;
}
