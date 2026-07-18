import { normalizeRoadsideAssistanceSelection } from "@/lib/roadside-assistance/pricing";
import type { RoadsideAssistanceSelection } from "@/lib/roadside-assistance/types";

export function parseRoadsideAssistanceFromBody(body: unknown): RoadsideAssistanceSelection {
  if (!body || typeof body !== "object") {
    return normalizeRoadsideAssistanceSelection(null);
  }
  const raw = (body as { roadsideAssistance?: unknown }).roadsideAssistance;
  return normalizeRoadsideAssistanceSelection(raw);
}

export function parseRoadsideAssistanceFromQuery(
  searchParams: URLSearchParams,
): RoadsideAssistanceSelection {
  const json = searchParams.get("roadsideAssistance");
  if (!json) return normalizeRoadsideAssistanceSelection(null);
  try {
    return normalizeRoadsideAssistanceSelection(JSON.parse(json));
  } catch {
    return normalizeRoadsideAssistanceSelection(null);
  }
}
