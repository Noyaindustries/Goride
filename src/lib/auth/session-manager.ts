import { createHash } from "crypto";
import { AccountStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { UserRole } from "@prisma/client";

export const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 7;

const SESSION_VALIDITY_CACHE_MS = 30_000;
const sessionValidityCache = new Map<string, { ok: boolean; until: number }>();

function readSessionValidityCache(hash: string): boolean | null {
  const hit = sessionValidityCache.get(hash);
  if (!hit || hit.until < Date.now()) {
    if (hit) sessionValidityCache.delete(hash);
    return null;
  }
  return hit.ok;
}

function writeSessionValidityCache(hash: string, ok: boolean): void {
  sessionValidityCache.set(hash, { ok, until: Date.now() + SESSION_VALIDITY_CACHE_MS });
}

export function invalidateSessionValidityCache(token: string): void {
  sessionValidityCache.delete(hashSessionToken(token));
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export type SessionMeta = {
  userAgent?: string;
  ipAddress?: string;
  deviceLabel?: string;
};

export async function registerSessionRecord(
  userId: string,
  token: string,
  meta: SessionMeta = {},
): Promise<void> {
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SEC * 1000);
  await prisma.userSession.create({
    data: {
      userId,
      tokenHash: hashSessionToken(token),
      deviceLabel: meta.deviceLabel ?? parseDeviceLabel(meta.userAgent),
      userAgent: meta.userAgent,
      ipAddress: meta.ipAddress,
      expiresAt,
    },
  });
}

export async function touchUserSession(token: string): Promise<void> {
  const hash = hashSessionToken(token);
  await prisma.userSession.updateMany({
    where: { tokenHash: hash, revokedAt: null },
    data: { lastActiveAt: new Date() },
  });
}

export async function isSessionValid(token: string): Promise<boolean> {
  const hash = hashSessionToken(token);
  const cached = readSessionValidityCache(hash);
  if (cached !== null) return cached;

  const session = await prisma.userSession.findUnique({
    where: { tokenHash: hash },
    select: {
      revokedAt: true,
      expiresAt: true,
      user: { select: { accountStatus: true } },
    },
  });
  const ok = Boolean(
    session &&
      !session.revokedAt &&
      session.expiresAt >= new Date() &&
      session.user.accountStatus === AccountStatus.active,
  );
  writeSessionValidityCache(hash, ok);
  return ok;
}

export type ResolvedProxySession = {
  userId: string;
  token: string;
  role: UserRole;
};

/** Une seule requête DB : validité session + rôle (proxy). */
export async function resolveProxySession(
  userId: string,
  token: string,
): Promise<ResolvedProxySession | null> {
  const hash = hashSessionToken(token);
  const cached = readSessionValidityCache(hash);
  if (cached === false) return null;

  const session = await prisma.userSession.findUnique({
    where: { tokenHash: hash },
    select: {
      userId: true,
      revokedAt: true,
      expiresAt: true,
      user: { select: { role: true, accountStatus: true } },
    },
  });

  if (
    !session ||
    session.revokedAt ||
    session.expiresAt < new Date() ||
    session.userId !== userId ||
    session.user.accountStatus !== AccountStatus.active
  ) {
    writeSessionValidityCache(hash, false);
    return null;
  }

  writeSessionValidityCache(hash, true);
  return { userId, token, role: session.user.role };
}

export async function revokeSessionByToken(token: string): Promise<void> {
  invalidateSessionValidityCache(token);
  const hash = hashSessionToken(token);
  await prisma.userSession.updateMany({
    where: { tokenHash: hash },
    data: { revokedAt: new Date() },
  });
}

export async function revokeSessionById(userId: string, sessionId: string): Promise<boolean> {
  const session = await prisma.userSession.findFirst({
    where: { id: sessionId, userId },
    select: { tokenHash: true },
  });
  const result = await prisma.userSession.updateMany({
    where: { id: sessionId, userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  if (result.count > 0 && session) {
    sessionValidityCache.delete(session.tokenHash);
  }
  return result.count > 0;
}

export async function revokeAllSessionsExcept(userId: string, exceptTokenHash?: string): Promise<number> {
  const result = await prisma.userSession.updateMany({
    where: {
      userId,
      revokedAt: null,
      ...(exceptTokenHash ? { NOT: { tokenHash: exceptTokenHash } } : {}),
    },
    data: { revokedAt: new Date() },
  });
  return result.count;
}

function parseDeviceLabel(userAgent?: string): string {
  if (!userAgent) return "Appareil inconnu";
  if (/iPhone|iPad/i.test(userAgent)) return "iOS";
  if (/Android/i.test(userAgent)) return "Android";
  if (/Windows/i.test(userAgent)) return "Windows";
  if (/Mac OS/i.test(userAgent)) return "macOS";
  if (/Linux/i.test(userAgent)) return "Linux";
  return "Navigateur web";
}
