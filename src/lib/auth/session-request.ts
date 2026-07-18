import type { NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/session";

function bearerToken(authorization: string | null): string | null {
  if (!authorization?.startsWith("Bearer ")) return null;
  const token = authorization.slice(7).trim();
  return token || null;
}

/** Lit le JWT de session depuis le cookie ou Authorization (app mobile / Expo web). */
export function readSessionTokenFromRequest(request: NextRequest): string | null {
  const fromCookie = request.cookies.get(SESSION_COOKIE)?.value;
  if (fromCookie) return fromCookie;
  return bearerToken(request.headers.get("authorization"));
}

export function readSessionTokenFromHeaders(headers: Headers): string | null {
  const auth = headers.get("authorization");
  return bearerToken(auth);
}

export function isGoRideMobileClient(request: Pick<NextRequest, "headers">): boolean {
  return request.headers.get("X-GoRide-Client") === "1";
}
