import type { SmartSearchFilters } from "@/lib/search/types";
import { TRENDING_CITIES } from "@/lib/search/types";

const CATEGORY_ALIASES: Record<string, string> = {
  economique: "economique",
  économique: "economique",
  eco: "economique",
  berline: "compacte",
  compacte: "compacte",
  suv: "suv",
  "4x4": "suv",
  luxe: "luxe",
  premium: "premium",
  electrique: "electrique",
  électrique: "electrique",
  hybride: "electrique",
};

const MONTHS: Record<string, number> = {
  janvier: 0,
  fevrier: 1,
  février: 1,
  mars: 2,
  avril: 3,
  mai: 4,
  juin: 5,
  juillet: 6,
  aout: 7,
  août: 7,
  septembre: 8,
  octobre: 9,
  novembre: 10,
  decembre: 11,
  décembre: 11,
};

function padDate(y: number, m: number, d: number): string {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function parseFrenchDates(text: string): { start?: string; end?: string } {
  const lower = text.toLowerCase();
  const range = lower.match(
    /du\s+(\d{1,2})\s+(?:au|à)\s+(\d{1,2})\s+(janvier|fevrier|février|mars|avril|mai|juin|juillet|aout|août|septembre|octobre|novembre|decembre|décembre)(?:\s+(\d{4}))?/i,
  );
  if (range) {
    const year = range[4] ? Number(range[4]) : new Date().getFullYear();
    const month = MONTHS[range[3].toLowerCase()];
    if (month == null) return {};
    const start = padDate(year, month, Number(range[1]));
    const end = padDate(year, month, Number(range[2]));
    return { start, end };
  }

  const iso = lower.match(/(\d{4}-\d{2}-\d{2})/g);
  if (iso && iso.length >= 2) return { start: iso[0], end: iso[1] };
  if (iso && iso.length === 1) return { start: iso[0] };

  return {};
}

export function parseVoiceSearchTranscript(
  transcript: string,
  extraCities: string[] = [],
): Partial<SmartSearchFilters> & { interpreted: string[] } {
  const lower = transcript.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  const interpreted: string[] = [];
  const filters: Partial<SmartSearchFilters> = { q: transcript.trim() || undefined };

  const cities = [...new Set([...TRENDING_CITIES, ...extraCities])];
  for (const city of cities) {
    const norm = city.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
    if (lower.includes(norm)) {
      filters.city = city;
      interpreted.push(`Ville : ${city}`);
      break;
    }
  }

  for (const [alias, category] of Object.entries(CATEGORY_ALIASES)) {
    const norm = alias.normalize("NFD").replace(/\p{M}/gu, "");
    if (lower.includes(norm)) {
      filters.category = category as SmartSearchFilters["category"];
      interpreted.push(`Catégorie : ${alias}`);
      break;
    }
  }

  const dates = parseFrenchDates(transcript);
  if (dates.start) {
    filters.start = dates.start;
    interpreted.push(`Départ : ${dates.start}`);
  }
  if (dates.end) {
    filters.end = dates.end;
    interpreted.push(`Retour : ${dates.end}`);
  }

  const priceMatch = lower.match(/(\d+)\s*(€|euros?|fcfa|francs?)/);
  if (priceMatch) {
    filters.maxPrice = Number(priceMatch[1]);
    interpreted.push(`Budget max : ${priceMatch[1]}`);
  }

  const seatsMatch = lower.match(/(\d+)\s*places?/);
  if (seatsMatch) {
    filters.minSeats = Number(seatsMatch[1]);
    interpreted.push(`${seatsMatch[1]} places min.`);
  }

  if (lower.includes("electrique") || lower.includes("électrique")) {
    filters.fuelType = "electrique";
    interpreted.push("Carburant : électrique");
  }

  if (lower.includes("automatique")) {
    filters.transmission = "automatique";
    interpreted.push("Boîte automatique");
  }

  return { ...filters, interpreted };
}
