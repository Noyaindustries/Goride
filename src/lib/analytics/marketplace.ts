import { createHmac } from "crypto";
import { MarketplaceAnalyticsEventType, type Prisma } from "@prisma/client";
import { periodStart, type AdminPeriod } from "@/lib/admin-period";
import { prisma } from "@/lib/prisma";
import { authSecretBytes } from "@/lib/security/auth-secret";

const SESSION_TIMEOUT_MS = 30 * 60 * 1000;
const MAX_STRING = 240;
const MARKETPLACE_PREFIXES = [
  "/",
  "/vehicules",
  "/recherche",
  "/reservation/panier",
  "/reserver",
  "/nos-services",
] as const;

export type MarketplaceAnalyticsPayload = {
  visitorId?: string;
  type?: string;
  path?: string;
  title?: string;
  referrer?: string;
  vehicleId?: string;
  vehicleName?: string;
  searchQuery?: string;
};

export type MarketplaceAnalyticsDashboard = {
  generatedAt: string;
  period: AdminPeriod;
  totals: {
    visitors: number;
    sessions: number;
    pageViews: number;
    vehicleViews: number;
    addToCart: number;
    checkoutStarts: number;
    onlineNow: number;
    connectedVisitors: number;
    conversionRate: number;
  };
  topPages: { path: string; views: number }[];
  topVehicles: { vehicleId: string | null; vehicleName: string; views: number }[];
  sources: { source: string; sessions: number }[];
  recentSessions: MarketplaceAnalyticsSessionRow[];
};

export type MarketplaceAnalyticsSessionRow = {
  id: string;
  visitorLabel: string;
  userName: string | null;
  userEmail: string | null;
  deviceType: string;
  browser: string | null;
  source: string;
  campaign: string | null;
  startedAt: string;
  lastSeenAt: string;
  landingPath: string;
  lastPath: string;
  pageViews: number;
  vehicleViews: number;
  addToCartCount: number;
  checkoutStarts: number;
};

function cleanString(value: unknown, max = MAX_STRING): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, max);
}

function cleanPath(value: unknown): string | null {
  const raw = cleanString(value, 500);
  if (!raw?.startsWith("/")) return null;
  if (raw.startsWith("/api") || raw.startsWith("/admin")) return null;
  return raw;
}

export function isMarketplacePath(path: string): boolean {
  const pathname = path.split(/[?#]/)[0] || "/";
  return MARKETPLACE_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function parseEventType(value: unknown): MarketplaceAnalyticsEventType | null {
  if (
    value === MarketplaceAnalyticsEventType.page_view ||
    value === MarketplaceAnalyticsEventType.vehicle_view ||
    value === MarketplaceAnalyticsEventType.add_to_cart ||
    value === MarketplaceAnalyticsEventType.checkout_start ||
    value === MarketplaceAnalyticsEventType.search
  ) {
    return value;
  }
  return null;
}

function hashValue(value: string | null | undefined): string | null {
  if (!value) return null;
  return createHmac("sha256", Buffer.from(authSecretBytes())).update(value).digest("hex");
}

function detectDevice(userAgent: string | null): { deviceType: string; browser: string | null; os: string | null } {
  const ua = userAgent ?? "";
  const lower = ua.toLowerCase();
  const deviceType = /ipad|tablet/i.test(ua)
    ? "tablet"
    : /mobi|android|iphone/i.test(ua)
      ? "mobile"
      : "desktop";
  const browser = lower.includes("edg/")
    ? "Edge"
    : lower.includes("chrome/")
      ? "Chrome"
      : lower.includes("safari/")
        ? "Safari"
        : lower.includes("firefox/")
          ? "Firefox"
          : null;
  const os = lower.includes("windows")
    ? "Windows"
    : lower.includes("android")
      ? "Android"
      : lower.includes("iphone") || lower.includes("ipad")
        ? "iOS"
        : lower.includes("mac os")
          ? "macOS"
          : null;
  return { deviceType, browser, os };
}

function attributionFrom(path: string, referrer: string | null): {
  source: string;
  medium: string | null;
  campaign: string | null;
} {
  const url = new URL(path, "https://goride.local");
  const utmSource = cleanString(url.searchParams.get("utm_source"), 80);
  const medium = cleanString(url.searchParams.get("utm_medium"), 80);
  const campaign = cleanString(url.searchParams.get("utm_campaign"), 120);
  if (utmSource) return { source: utmSource, medium, campaign };

  if (url.searchParams.has("gclid")) {
    return { source: "google", medium: "cpc", campaign };
  }

  if (referrer) {
    try {
      const host = new URL(referrer).hostname.replace(/^www\./, "");
      return { source: host || "referral", medium: "referral", campaign };
    } catch {
      return { source: "referral", medium: "referral", campaign };
    }
  }

  return { source: "direct", medium: null, campaign };
}

export async function recordMarketplaceAnalyticsEvent(input: {
  payload: MarketplaceAnalyticsPayload;
  userId: string | null;
  ipAddress?: string;
  userAgent?: string;
}) {
  const visitorId = cleanString(input.payload.visitorId, 80);
  const type = parseEventType(input.payload.type);
  const path = cleanPath(input.payload.path);

  if (!visitorId || !type || !path || !isMarketplacePath(path)) {
    return { accepted: false as const };
  }

  const now = new Date();
  const referrer = cleanString(input.payload.referrer, 500);
  const attribution = attributionFrom(path, referrer);
  const device = detectDevice(input.userAgent ?? null);
  const recentCutoff = new Date(now.getTime() - SESSION_TIMEOUT_MS);

  const existing = await prisma.marketplaceVisitSession.findFirst({
    where: {
      visitorId,
      lastSeenAt: { gte: recentCutoff },
    },
    orderBy: { lastSeenAt: "desc" },
  });

  const increments = {
    pageViews: type === MarketplaceAnalyticsEventType.page_view ? 1 : 0,
    vehicleViews: type === MarketplaceAnalyticsEventType.vehicle_view ? 1 : 0,
    addToCartCount: type === MarketplaceAnalyticsEventType.add_to_cart ? 1 : 0,
    checkoutStarts: type === MarketplaceAnalyticsEventType.checkout_start ? 1 : 0,
  };

  const session = existing
    ? await prisma.marketplaceVisitSession.update({
        where: { id: existing.id },
        data: {
          userId: input.userId ?? existing.userId,
          lastSeenAt: now,
          lastPath: path,
          pageViews: { increment: increments.pageViews },
          vehicleViews: { increment: increments.vehicleViews },
          addToCartCount: { increment: increments.addToCartCount },
          checkoutStarts: { increment: increments.checkoutStarts },
        },
      })
    : await prisma.marketplaceVisitSession.create({
        data: {
          visitorId,
          userId: input.userId,
          startedAt: now,
          lastSeenAt: now,
          landingPath: path,
          lastPath: path,
          referrer,
          source: attribution.source,
          medium: attribution.medium,
          campaign: attribution.campaign,
          deviceType: device.deviceType,
          browser: device.browser,
          os: device.os,
          ipHash: hashValue(input.ipAddress),
          userAgentHash: hashValue(input.userAgent),
          ...increments,
        },
      });

  await prisma.marketplaceAnalyticsEvent.create({
    data: {
      sessionId: session.id,
      visitorId,
      userId: input.userId,
      type,
      path,
      title: cleanString(input.payload.title),
      referrer,
      vehicleId: cleanString(input.payload.vehicleId, 80),
      vehicleName: cleanString(input.payload.vehicleName),
      searchQuery: cleanString(input.payload.searchQuery),
      metadata: attribution as Prisma.InputJsonValue,
    },
  });

  return { accepted: true as const };
}

function topCounts<T extends string | null>(
  values: T[],
  fallback: string,
  limit: number,
): { key: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const value of values) {
    const key = value || fallback;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key, count]) => ({ key, count }));
}

export async function getMarketplaceAnalyticsDashboard(
  period: AdminPeriod,
): Promise<MarketplaceAnalyticsDashboard> {
  const since = periodStart(period);
  const now = new Date();
  const onlineSince = new Date(now.getTime() - 5 * 60 * 1000);

  const [sessions, events] = await Promise.all([
    prisma.marketplaceVisitSession.findMany({
      where: { lastSeenAt: { gte: since } },
      orderBy: { lastSeenAt: "desc" },
      take: 500,
    }),
    prisma.marketplaceAnalyticsEvent.findMany({
      where: { occurredAt: { gte: since } },
      orderBy: { occurredAt: "desc" },
      take: 5000,
    }),
  ]);

  const userIds = [...new Set(sessions.map((s) => s.userId).filter((id): id is string => Boolean(id)))];
  const users = userIds.length
    ? await prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, name: true, email: true },
      })
    : [];
  const userById = new Map(users.map((user) => [user.id, user]));
  const visitorIds = new Set(sessions.map((s) => s.visitorId));
  const pageViews = events.filter((event) => event.type === MarketplaceAnalyticsEventType.page_view);
  const vehicleViews = events.filter((event) => event.type === MarketplaceAnalyticsEventType.vehicle_view);
  const addToCart = events.filter((event) => event.type === MarketplaceAnalyticsEventType.add_to_cart);
  const checkoutStarts = events.filter((event) => event.type === MarketplaceAnalyticsEventType.checkout_start);

  return {
    generatedAt: now.toISOString(),
    period,
    totals: {
      visitors: visitorIds.size,
      sessions: sessions.length,
      pageViews: pageViews.length,
      vehicleViews: vehicleViews.length,
      addToCart: addToCart.length,
      checkoutStarts: checkoutStarts.length,
      onlineNow: sessions.filter((session) => session.lastSeenAt >= onlineSince).length,
      connectedVisitors: userIds.length,
      conversionRate:
        pageViews.length > 0 ? Math.round((checkoutStarts.length / pageViews.length) * 1000) / 10 : 0,
    },
    topPages: topCounts(
      pageViews.map((event) => event.path),
      "/",
      8,
    ).map(({ key, count }) => ({ path: key, views: count })),
    topVehicles: topCounts(
      vehicleViews.map((event) => event.vehicleName ?? event.vehicleId ?? null),
      "Véhicule inconnu",
      8,
    ).map(({ key, count }) => {
      const match = vehicleViews.find((event) => event.vehicleName === key || event.vehicleId === key);
      return { vehicleId: match?.vehicleId ?? null, vehicleName: key, views: count };
    }),
    sources: topCounts(
      sessions.map((session) => session.source),
      "direct",
      8,
    ).map(({ key, count }) => ({ source: key, sessions: count })),
    recentSessions: sessions.slice(0, 40).map((session) => {
      const user = session.userId ? userById.get(session.userId) : null;
      return {
        id: session.id,
        visitorLabel: `Visiteur #${session.visitorId.slice(0, 6).toUpperCase()}`,
        userName: user?.name ?? null,
        userEmail: user?.email ?? null,
        deviceType: session.deviceType,
        browser: session.browser,
        source: session.source ?? "direct",
        campaign: session.campaign,
        startedAt: session.startedAt.toISOString(),
        lastSeenAt: session.lastSeenAt.toISOString(),
        landingPath: session.landingPath,
        lastPath: session.lastPath,
        pageViews: session.pageViews,
        vehicleViews: session.vehicleViews,
        addToCartCount: session.addToCartCount,
        checkoutStarts: session.checkoutStarts,
      };
    }),
  };
}
