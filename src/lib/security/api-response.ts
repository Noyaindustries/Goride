import { NextResponse } from "next/server";
import { applySecurityHeaders } from "@/lib/security/headers";

export function secureJson(
  body: unknown,
  init?: { status?: number; headers?: Record<string, string> },
): NextResponse {
  const res = NextResponse.json(body, { status: init?.status ?? 200 });
  if (init?.headers) {
    for (const [k, v] of Object.entries(init.headers)) {
      res.headers.set(k, v);
    }
  }
  return applySecurityHeaders(res);
}
