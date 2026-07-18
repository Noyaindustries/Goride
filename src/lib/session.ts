import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";
import { readSessionTokenFromHeaders } from "@/lib/auth/session-request";
import { authSecretBytes } from "@/lib/security/auth-secret";

const MAX_AGE_SEC = 60 * 60 * 24 * 7;

/** Cookie session : préfixe __Host- en production (Secure, Path=/, pas de Domain). */
export function sessionCookieName(): string {
  return process.env.NODE_ENV === "production" ? "__Host-goride_session" : "goride_session";
}

export const SESSION_COOKIE = sessionCookieName();

export async function createSessionToken(userId: string, sessionId?: string): Promise<string> {
  const jwt = new SignJWT({
    sub: userId,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SEC}s`);
  if (sessionId) {
    jwt.setJti(sessionId);
  }
  return jwt.sign(authSecretBytes());
}

export type VerifiedSession = {
  userId: string;
  token: string;
};

export async function verifySessionToken(token: string): Promise<string | null> {
  const result = await verifySessionTokenFull(token);
  return result?.userId ?? null;
}

export async function verifySessionTokenFull(token: string): Promise<VerifiedSession | null> {
  try {
    const { payload } = await jwtVerify(token, authSecretBytes());
    if (typeof payload.sub !== "string") return null;
    return { userId: payload.sub, token };
  } catch {
    return null;
  }
}

export async function getSessionToken(): Promise<string | null> {
  const fromCookie = (await cookies()).get(SESSION_COOKIE)?.value;
  if (fromCookie) return fromCookie;
  return readSessionTokenFromHeaders(await headers());
}

export async function getSessionUserId(): Promise<string | null> {
  const token = await getSessionToken();
  if (!token) return null;

  const { isSessionValid } = await import("@/lib/auth/session-manager");
  if (!(await isSessionValid(token))) return null;

  return verifySessionToken(token);
}

export function sessionCookieOptions(maxAge = MAX_AGE_SEC) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    /** lax : requis pour conserver la session après redirection Google/OAuth */
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export async function setSessionCookie(token: string): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions());
}

export async function clearSessionCookie(): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, "", sessionCookieOptions(0));
}
