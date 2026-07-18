import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { readSessionTokenFromRequest } from "@/lib/auth/session-request";
import { revokeSessionByToken } from "@/lib/auth/session-manager";
import { writeAuditLog } from "@/lib/security/audit";
import { securityContextFromRequest } from "@/lib/security/request-context";
import { clearSessionCookie, verifySessionToken } from "@/lib/session";

export async function POST(request: NextRequest) {
  const sec = securityContextFromRequest(request);
  const token = readSessionTokenFromRequest(request);
  const userId = token ? await verifySessionToken(token) : null;
  const user = userId ? await getCurrentUser() : null;

  if (token) {
    await revokeSessionByToken(token);
  }
  await clearSessionCookie();

  await writeAuditLog({
    userId: userId ?? undefined,
    actorEmail: user?.email,
    action: "logout",
    ipAddress: sec.ipAddress,
    userAgent: sec.userAgent,
  });

  return NextResponse.json({ ok: true });
}
