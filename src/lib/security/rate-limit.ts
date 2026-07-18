type Bucket = {
  count: number;
  resetAt: number;
};

const store = new Map<string, Bucket>();
const MAX_BUCKETS = 20_000;

function pruneRateLimitStore(now: number): void {
  if (store.size <= MAX_BUCKETS) return;
  for (const [key, bucket] of store) {
    if (now >= bucket.resetAt) store.delete(key);
    if (store.size <= MAX_BUCKETS * 0.8) break;
  }
}

export type RateLimitPolicy = {
  /** Fenêtre glissante en ms */
  windowMs: number;
  /** Nombre max de requêtes par fenêtre */
  max: number;
};

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
};

function checkRateLimitMemory(key: string, policy: RateLimitPolicy): RateLimitResult {
  const now = Date.now();
  pruneRateLimitStore(now);
  const bucket = store.get(key);

  if (!bucket || now >= bucket.resetAt) {
    store.set(key, { count: 1, resetAt: now + policy.windowMs });
    return {
      allowed: true,
      remaining: policy.max - 1,
      retryAfterSec: 0,
    };
  }

  if (bucket.count >= policy.max) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }

  bucket.count += 1;
  store.set(key, bucket);
  return {
    allowed: true,
    remaining: policy.max - bucket.count,
    retryAfterSec: 0,
  };
}

/** Mémoire locale (dev / secours). */
export function checkRateLimit(key: string, policy: RateLimitPolicy): RateLimitResult {
  return checkRateLimitMemory(key, policy);
}

const usePersistent =
  process.env.RATE_LIMIT_BACKEND !== "memory" &&
  process.env.NODE_ENV === "production";

/** Rate limit pour le proxy : MongoDB en production, mémoire sinon. */
export async function checkRateLimitDistributed(
  key: string,
  policy: RateLimitPolicy,
): Promise<RateLimitResult> {
  if (!usePersistent) {
    return checkRateLimitMemory(key, policy);
  }
  try {
    const { checkRateLimitPersistent } = await import("@/lib/security/rate-limit-persistent");
    return await checkRateLimitPersistent(key, policy);
  } catch (error) {
    console.error("[security] rate-limit persistent fallback:", error);
    return checkRateLimitMemory(key, policy);
  }
}

export function rateLimitKey(prefix: string, ip: string | undefined, extra?: string): string {
  return `${prefix}:${extra ?? ""}:${ip ?? "unknown"}`;
}

/** Politiques centralisées */
export const RATE_LIMITS = {
  authLogin: { windowMs: 15 * 60_000, max: 12 },
  authRegister: { windowMs: 60 * 60_000, max: 6 },
  authPhone: { windowMs: 15 * 60_000, max: 8 },
  authPasswordReset: { windowMs: 15 * 60_000, max: 6 },
  auth2fa: { windowMs: 15 * 60_000, max: 8 },
  checkinUnlock: { windowMs: 10 * 60_000, max: 5 },
  /** Formulaire contact / leads (anti-spam) */
  contactPost: { windowMs: 15 * 60_000, max: 10 },
  /** Recherche publique (anti-scraping / brute force) */
  search: { windowMs: 60_000, max: 90 },
  /** Tentatives de codes promo */
  promoValidate: { windowMs: 15 * 60_000, max: 25 },
  /** Webhook paiement interne (PATCH /api/bookings) */
  paymentWebhook: { windowMs: 60_000, max: 30 },
  /** Création / modification annonces hôte */
  hostMutation: { windowMs: 60 * 60_000, max: 40 },
  /** Mutations admin (hors GET) */
  adminMutation: { windowMs: 60_000, max: 80 },
  /** Chat support (anti-abus / coût IA) */
  supportChat: { windowMs: 15 * 60_000, max: 20 },
  /** Lecture médias check-in / check-out */
  bookingMedia: { windowMs: 60_000, max: 120 },
  searchImage: { windowMs: 60_000, max: 15 },
  calendarStream: { windowMs: 60_000, max: 40 },
  apiSensitive: { windowMs: 60_000, max: 40 },
  /** Plafond global mutations API authentifiées / internes */
  apiMutationGlobal: { windowMs: 60_000, max: 120 },
} as const satisfies Record<string, RateLimitPolicy>;
