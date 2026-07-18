import { normalizeAdditionalServiceSelections } from "@/lib/additional-services/pricing";
import type { AdditionalServiceSelection } from "@/lib/additional-services/types";

export function parseAdditionalServicesFromBody(body: unknown): AdditionalServiceSelection[] {
  if (!body || typeof body !== "object") return [];
  const raw = (body as { additionalServices?: unknown }).additionalServices;
  return normalizeAdditionalServiceSelections(raw);
}

export function parseAdditionalServicesFromQuery(
  searchParams: URLSearchParams,
): AdditionalServiceSelection[] {
  const json = searchParams.get("additionalServices");
  if (!json) return [];
  try {
    return normalizeAdditionalServiceSelections(JSON.parse(json));
  } catch {
    return [];
  }
}
