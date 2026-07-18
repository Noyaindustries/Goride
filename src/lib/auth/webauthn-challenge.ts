import type { NextRequest } from "next/server";
import { consumeChallengeCookie } from "@/lib/auth/challenge-cookie";
import { isGoRideMobileClient } from "@/lib/auth/session-request";

/** Lit le défi WebAuthn (cookie site web ou corps requête app mobile). */
export async function consumeWebAuthnChallenge(
  request: NextRequest,
  bodyChallenge?: unknown,
): Promise<string | null> {
  if (isGoRideMobileClient(request) && typeof bodyChallenge === "string" && bodyChallenge.length > 0) {
    return bodyChallenge;
  }
  return consumeChallengeCookie();
}
