import type { NextRequest } from "next/server";
import { isExemptClientMutationHeader } from "@/lib/security/public-mutation-routes";
import { isProduction } from "@/lib/security/production-config";

const MUTATION_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/** En-tête attendu des appels fetch du front (complément à la vérification d'origine). */
export const CLIENT_MUTATION_HEADER = "X-GoRide-Client";

export function requiresClientMutationHeader(pathname: string, method: string): boolean {
  if (!isProduction()) return false;
  if (!pathname.startsWith("/api")) return false;
  if (!MUTATION_METHODS.has(method.toUpperCase())) return false;
  if (pathname.startsWith("/api/stripe/webhook")) return false;
  if (pathname.startsWith("/api/webhooks/wave")) return false;
  if (pathname.startsWith("/api/webhooks/orange-money")) return false;
  if (pathname === "/api/bookings" && method.toUpperCase() === "PATCH") return false;
  if (isExemptClientMutationHeader(pathname)) return false;
  return true;
}

export function hasValidClientMutationHeader(request: NextRequest): boolean {
  return request.headers.get(CLIENT_MUTATION_HEADER) === "1";
}
