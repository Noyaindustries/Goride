import { randomUUID } from "crypto";
import type { User } from "@prisma/client";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { isGoRideMobileClient } from "@/lib/auth/session-request";
import { toPublicUser, type PublicUser } from "@/lib/auth";
import { registerSessionRecord, type SessionMeta } from "@/lib/auth/session-manager";
import {
  createSessionToken,
  SESSION_COOKIE,
  sessionCookieOptions,
  setSessionCookie,
} from "@/lib/session";

export async function establishSession(
  user: User,
  meta: SessionMeta = {},
  redirectResponse?: NextResponse,
): Promise<{ user: PublicUser; token: string }> {
  const sessionId = randomUUID();
  const token = await createSessionToken(user.id, sessionId);
  await registerSessionRecord(user.id, token, meta);

  if (redirectResponse) {
    redirectResponse.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  } else {
    await setSessionCookie(token);
  }

  return { user: toPublicUser(user), token };
}

/** Réponse JSON avec cookie de session attaché (évite les échecs de `cookies().set` sur certaines routes API). */
export async function jsonWithSession(
  user: User,
  meta: SessionMeta = {},
  init?: ResponseInit,
  request?: Pick<NextRequest, "headers">,
): Promise<NextResponse> {
  const sessionId = randomUUID();
  const token = await createSessionToken(user.id, sessionId);
  await registerSessionRecord(user.id, token, meta);
  const publicUser = toPublicUser(user);
  const body =
    request && isGoRideMobileClient(request)
      ? { ...publicUser, sessionToken: token }
      : publicUser;
  const response = NextResponse.json(body, init);
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return response;
}
