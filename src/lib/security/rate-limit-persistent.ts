import { prisma } from "@/lib/prisma";
import type { RateLimitPolicy, RateLimitResult } from "@/lib/security/rate-limit";

let cleanupCounter = 0;

async function pruneExpiredBuckets(): Promise<void> {
  cleanupCounter += 1;
  if (cleanupCounter % 50 !== 0) return;
  try {
    await prisma.rateLimitBucket.deleteMany({
      where: { resetAt: { lt: new Date() } },
    });
  } catch {
    /* ignore */
  }
}

/** Rate limit partagé via MongoDB (multi-instances). */
export async function checkRateLimitPersistent(
  key: string,
  policy: RateLimitPolicy,
): Promise<RateLimitResult> {
  const now = Date.now();
  const resetAt = new Date(now + policy.windowMs);

  await pruneExpiredBuckets();

  const existing = await prisma.rateLimitBucket.findUnique({ where: { key } });

  if (!existing || existing.resetAt.getTime() <= now) {
    await prisma.rateLimitBucket.upsert({
      where: { key },
      create: { key, count: 1, resetAt },
      update: { count: 1, resetAt },
    });
    return {
      allowed: true,
      remaining: policy.max - 1,
      retryAfterSec: 0,
    };
  }

  if (existing.count >= policy.max) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt.getTime() - now) / 1000)),
    };
  }

  const updated = await prisma.rateLimitBucket.update({
    where: { key },
    data: { count: { increment: 1 } },
  });

  return {
    allowed: true,
    remaining: Math.max(0, policy.max - updated.count),
    retryAfterSec: 0,
  };
}
