import type { NextRequest, NextResponse } from "next/server";
import { getSiteUrl, normalizeEnvUrl } from "@/lib/site-url";
import { isProduction } from "@/lib/security/production-config";

function normalizeOrigin(origin: string): string {
  return origin.replace(/\/$/, "");
}

function allowedOrigins(): string[] {
  const site = normalizeEnvUrl(process.env.SITE_URL);
  const extras = (process.env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((o) => normalizeEnvUrl(o) ?? o.trim().replace(/\/$/, ""))
    .filter(Boolean);

  const set = new Set<string>();
  const siteUrl = site ?? getSiteUrl();
  if (siteUrl) set.add(normalizeOrigin(siteUrl));
  for (const o of extras) set.add(normalizeOrigin(o));

  return [...set];
}

export function isCorsAllowedOrigin(requestOrigin: string): boolean {
  const origin = normalizeOrigin(requestOrigin);

  if (!isProduction()) {
    // Dev / Expo web : allow local origins of any port.
    try {
      const u = new URL(origin);
      if (u.hostname === "localhost" || u.hostname === "127.0.0.1") return true;
      if (/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(`${u.hostname}.`)) return true;
    } catch {
      // ignore
    }
  }

  const allowed = allowedOrigins();
  return allowed.some((a) => origin === a || origin.startsWith(`${a}/`));
}

export function applyCorsHeaders(
  response: NextResponse,
  request: NextRequest,
): NextResponse {
  const origin = request.headers.get("origin");
  if (!origin) return response;

  if (!isCorsAllowedOrigin(origin)) return response;

  response.headers.set("Access-Control-Allow-Origin", normalizeOrigin(origin));
  response.headers.set("Vary", "Origin");
  response.headers.set("Access-Control-Allow-Credentials", "true");
  response.headers.set(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  );
  response.headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, X-GoRide-Client, X-Requested-With",
  );
  response.headers.set("Access-Control-Max-Age", "86400");

  return response;
}

