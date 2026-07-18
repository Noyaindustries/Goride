import { NextRequest, NextResponse } from "next/server";
import { prismaErrorResponse } from "@/lib/api-handler";
import { requireAuthUserId } from "@/lib/auth";
import {
  checkAndNotifyAlerts,
  processAllActiveAvailabilityAlerts,
} from "@/lib/search/alerts";

function isCronAuthorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const auth = request.headers.get("authorization");
  if (auth === `Bearer ${secret}`) return true;
  return request.headers.get("x-cron-secret") === secret;
}

/** Vérifie les alertes actives (utilisateur connecté ou tâche cron). */
export async function POST(request: NextRequest) {
  try {
    if (isCronAuthorized(request)) {
      const result = await processAllActiveAvailabilityAlerts();
      return NextResponse.json({ scope: "all", ...result });
    }

    const userId = await requireAuthUserId();
    const result = await checkAndNotifyAlerts(userId);
    return NextResponse.json({ scope: "user", userId, ...result });
  } catch (error) {
    if (error instanceof Error && error.message === "Authentification requise") {
      return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
    }
    return prismaErrorResponse(error, "api/search/alerts/check");
  }
}
