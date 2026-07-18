import type { NextRequest } from "next/server";
import type { SessionMeta } from "@/lib/auth/session-manager";

export function sessionMetaFromRequest(request: NextRequest): SessionMeta {
  return {
    userAgent: request.headers.get("user-agent") ?? undefined,
    ipAddress:
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      request.headers.get("x-real-ip") ??
      undefined,
  };
}
