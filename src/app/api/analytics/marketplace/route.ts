import { NextRequest, NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/session";
import {
  recordMarketplaceAnalyticsEvent,
  type MarketplaceAnalyticsPayload,
} from "@/lib/analytics/marketplace";
import { appCorsPreflight, withAppCors } from "@/lib/http/app-cors";
import { securityContextFromRequest } from "@/lib/security/request-context";

export async function POST(request: NextRequest) {
  try {
    const payload = (await request.json()) as MarketplaceAnalyticsPayload;
    const sec = securityContextFromRequest(request);
    let userId: string | null = null;

    try {
      userId = await getSessionUserId();
    } catch {
      userId = null;
    }

    const result = await recordMarketplaceAnalyticsEvent({
      payload,
      userId,
      ipAddress: sec.ipAddress,
      userAgent: sec.userAgent,
    });

    return withAppCors(request, NextResponse.json(result));
  } catch {
    return withAppCors(request, NextResponse.json({ accepted: false }, { status: 400 }));
  }
}

export function OPTIONS(request: NextRequest) {
  return appCorsPreflight(request);
}
