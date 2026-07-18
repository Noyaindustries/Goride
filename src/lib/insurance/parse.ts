import { normalizeInsuranceSelection } from "@/lib/insurance/pricing";
import type { InsuranceSelection } from "@/lib/insurance/types";

export function parseInsuranceFromBody(body: unknown): InsuranceSelection {
  if (!body || typeof body !== "object") {
    return normalizeInsuranceSelection(null);
  }
  const raw = (body as { insurance?: unknown }).insurance;
  return normalizeInsuranceSelection(raw);
}

export function parseInsuranceFromQuery(searchParams: URLSearchParams): InsuranceSelection {
  const json = searchParams.get("insurance");
  if (!json) return normalizeInsuranceSelection(null);
  try {
    return normalizeInsuranceSelection(JSON.parse(json));
  } catch {
    return normalizeInsuranceSelection(null);
  }
}
