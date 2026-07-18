import { cookies } from "next/headers";

const CHALLENGE_COOKIE = "goride_webauthn_challenge";
const MAX_AGE = 300;

export async function setChallengeCookie(challenge: string): Promise<void> {
  (await cookies()).set(CHALLENGE_COOKIE, challenge, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function consumeChallengeCookie(): Promise<string | null> {
  const store = await cookies();
  const value = store.get(CHALLENGE_COOKIE)?.value ?? null;
  if (value) {
    store.set(CHALLENGE_COOKIE, "", { maxAge: 0, path: "/" });
  }
  return value;
}
