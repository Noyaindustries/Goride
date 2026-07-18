import type { SmartSearchFilters } from "@/lib/search/types";

export type ImageSearchResult = {
  filters: Partial<SmartSearchFilters>;
  labels: string[];
  source: "openai" | "heuristic";
  confidence: number;
};

function heuristicFromLabels(labels: string[]): Partial<SmartSearchFilters> {
  const lower = labels.join(" ").toLowerCase();
  const filters: Partial<SmartSearchFilters> = {};

  if (/suv|4x4|jeep|land rover|range rover|toyota rav4|cr-v/i.test(lower)) {
    filters.category = "suv";
  } else if (/tesla|leaf|id\.|électrique|electric|ev charger/i.test(lower)) {
    filters.category = "electrique";
    filters.fuelType = "electrique";
  } else if (/mercedes|bmw|audi|porsche|lexus|luxe|luxury|premium/i.test(lower)) {
    filters.category = "premium";
  } else if (/compact|citadine|polo|clio|yaris/i.test(lower)) {
    filters.category = "compacte";
  } else if (/van|minibus|multivan|scenic|suv/i.test(lower)) {
    filters.category = "suv";
  }

  if (/automatic|automatique/i.test(lower)) filters.transmission = "automatique";
  if (/\b(\d)\s*seat|\b(\d)\s*places/i.test(lower)) {
    const m = lower.match(/\b([5-9])\s*(seat|places)/);
    if (m) filters.minSeats = Number(m[1]);
  }

  return filters;
}

export async function classifySearchImage(
  imageBase64: string,
  mimeType = "image/jpeg",
): Promise<ImageSearchResult> {
  const key = process.env.OPENAI_API_KEY?.trim();
  const dataUrl = imageBase64.startsWith("data:")
    ? imageBase64
    : `data:${mimeType};base64,${imageBase64.replace(/^data:[^;]+;base64,/, "")}`;

  if (key) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: process.env.IDENTITY_OPENAI_MODEL ?? "gpt-4o-mini",
          max_tokens: 300,
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: `Tu analyses une photo pour une app de location de voitures en Afrique de l'Ouest.
Réponds UNIQUEMENT en JSON : {"labels":["..."],"category":"economique|compacte|suv|premium|luxe|electrique|null","fuelType":"essence|diesel|electrique|hybride|null","transmission":"manuelle|automatique|null","minSeats":number|null,"confidence":0-1}`,
                },
                { type: "image_url", image_url: { url: dataUrl } },
              ],
            },
          ],
        }),
      });

      if (res.ok) {
        const json = (await res.json()) as {
          choices?: { message?: { content?: string } }[];
        };
        const raw = json.choices?.[0]?.message?.content ?? "{}";
        const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim()) as {
          labels?: string[];
          category?: string | null;
          fuelType?: string | null;
          transmission?: string | null;
          minSeats?: number | null;
          confidence?: number;
        };
        const filters: Partial<SmartSearchFilters> = {};
        if (parsed.category && parsed.category !== "null") {
          filters.category = parsed.category as SmartSearchFilters["category"];
        }
        if (parsed.fuelType && parsed.fuelType !== "null") {
          filters.fuelType = parsed.fuelType as SmartSearchFilters["fuelType"];
        }
        if (parsed.transmission && parsed.transmission !== "null") {
          filters.transmission = parsed.transmission as SmartSearchFilters["transmission"];
        }
        if (parsed.minSeats) filters.minSeats = parsed.minSeats;

        return {
          filters,
          labels: parsed.labels ?? [],
          source: "openai",
          confidence: parsed.confidence ?? 0.85,
        };
      }
    } catch (e) {
      console.warn("[search/image] OpenAI", e);
    }
  }

  const labels = ["véhicule", "automobile"];
  return {
    filters: heuristicFromLabels(labels),
    labels,
    source: "heuristic",
    confidence: 0.35,
  };
}
