import type { NextRequest } from "next/server";

export type SecurityRequestContext = {
  ipAddress?: string;
  userAgent?: string;
  latitude?: number;
  longitude?: number;
};

export function securityContextFromRequest(request: NextRequest): SecurityRequestContext {
  const lat = request.headers.get("x-goride-latitude");
  const lng = request.headers.get("x-goride-longitude");
  const trustProxy = process.env.TRUST_PROXY === "1" || process.env.TRUST_PROXY === "true";

  let ipAddress: string | undefined;
  if (trustProxy) {
    ipAddress =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      request.headers.get("x-real-ip") ??
      undefined;
  } else if (process.env.NODE_ENV !== "production") {
    ipAddress =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      request.headers.get("x-real-ip") ??
      undefined;
  }

  return {
    userAgent: request.headers.get("user-agent") ?? undefined,
    ipAddress,
    latitude: lat ? Number(lat) : undefined,
    longitude: lng ? Number(lng) : undefined,
  };
}
