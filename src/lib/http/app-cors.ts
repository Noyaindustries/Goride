import { NextRequest, NextResponse } from "next/server";

const DEV_ORIGIN_PATTERN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const METHODS = "GET, OPTIONS";
const HEADERS = "Accept, Content-Type";

function configuredOrigins(): string[] {
  return (process.env.MOBILE_APP_ORIGINS ?? process.env.MOBILE_APP_ORIGIN ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function resolveAllowedOrigin(request: NextRequest): string | null {
  const origin = request.headers.get("origin");
  if (!origin) return null;

  if (configuredOrigins().includes(origin)) return origin;
  if (process.env.NODE_ENV !== "production" && DEV_ORIGIN_PATTERN.test(origin)) {
    return origin;
  }

  return null;
}

export function withAppCors(request: NextRequest, response: NextResponse): NextResponse {
  const origin = resolveAllowedOrigin(request);
  if (!origin) return response;

  response.headers.set("Access-Control-Allow-Credentials", "true");
  response.headers.set("Access-Control-Allow-Headers", HEADERS);
  response.headers.set("Access-Control-Allow-Methods", METHODS);
  response.headers.set("Access-Control-Allow-Origin", origin);
  response.headers.set("Vary", "Origin");

  return response;
}

export function appCorsPreflight(request: NextRequest): NextResponse {
  const origin = resolveAllowedOrigin(request);
  if (!origin) {
    return new NextResponse(null, { status: 204 });
  }

  return new NextResponse(null, {
    headers: {
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Headers": HEADERS,
      "Access-Control-Allow-Methods": METHODS,
      "Access-Control-Allow-Origin": origin,
      Vary: "Origin",
    },
    status: 204,
  });
}
