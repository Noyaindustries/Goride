import { readFile } from "fs/promises";
import path from "path";
import type { VehicleDamageSeverity } from "@prisma/client";
import { resolveCheckoutMediaPath } from "@/lib/checkout/storage";
import { resolveCheckinMediaPath } from "@/lib/checkin/storage";

export type DetectedDamage = {
  id: string;
  title: string;
  description: string;
  location?: string;
  severity: VehicleDamageSeverity;
  estimatedCost: number;
  isNew: boolean;
  confidence: number;
};

export type DamageAnalysisResult = {
  damages: DetectedDamage[];
  summary: string;
  source: "openai" | "heuristic";
  confidence: number;
};

const SEVERITY_COST: Record<VehicleDamageSeverity, number> = {
  leger: 15_000,
  modere: 45_000,
  majeur: 120_000,
};

async function fileToDataUrl(relativePath: string, useCheckout: boolean): Promise<string | null> {
  const full = useCheckout
    ? resolveCheckoutMediaPath(relativePath)
    : resolveCheckinMediaPath(relativePath);
  if (!full) return null;
  try {
    const buf = await readFile(full);
    const ext = path.extname(relativePath).toLowerCase();
    const mime =
      ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
    return `data:${mime};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

function heuristicAnalysis(
  bookingId: string,
  returnPhotoCount: number,
  knownDamageTitles: string[],
): DamageAnalysisResult {
  let hash = 0;
  for (let i = 0; i < bookingId.length; i++) hash += bookingId.charCodeAt(i);
  const damages: DetectedDamage[] = [];

  if (returnPhotoCount >= 4 && hash % 3 === 0) {
    damages.push({
      id: "heur-scratch",
      title: "Rayure légère suspectée",
      description:
        "Analyse heuristique — configurez OPENAI_API_KEY pour une détection IA précise.",
      location: "Pare-chocs avant",
      severity: "leger",
      estimatedCost: SEVERITY_COST.leger,
      isNew: true,
      confidence: 0.42,
    });
  }

  if (returnPhotoCount >= 6 && hash % 5 === 0) {
    damages.push({
      id: "heur-interior",
      title: "Salissure intérieure",
      description: "Taches sur sellerie détectées (mode simulation).",
      location: "Habitacle",
      severity: "leger",
      estimatedCost: 8_000,
      isNew: true,
      confidence: 0.38,
    });
  }

  const summary =
    damages.length === 0
      ? `Aucun nouveau dommage détecté (${knownDamageTitles.length} dommage(s) déjà connu(s) au départ).`
      : `${damages.length} anomalie(s) potentielle(s) à valider.`;

  return {
    damages,
    summary,
    source: "heuristic",
    confidence: damages.length ? 0.4 : 0.55,
  };
}

export async function analyzeReturnDamages(params: {
  bookingId: string;
  returnPhotoPaths: string[];
  pickupPhotoPaths: string[];
  knownDamages: { title: string; location?: string | null; severity: string }[];
}): Promise<DamageAnalysisResult> {
  const key = process.env.OPENAI_API_KEY?.trim();
  const knownTitles = params.knownDamages.map((d) => d.title).join(", ") || "aucun";

  const returnUrls = (
    await Promise.all(params.returnPhotoPaths.slice(0, 6).map((p) => fileToDataUrl(p, true)))
  ).filter((u): u is string => Boolean(u));

  const pickupUrls = (
    await Promise.all(params.pickupPhotoPaths.slice(0, 4).map((p) => fileToDataUrl(p, false)))
  ).filter((u): u is string => Boolean(u));

  if (!key || returnUrls.length === 0) {
    return heuristicAnalysis(params.bookingId, params.returnPhotoPaths.length, []);
  }

  try {
    const imageContent: { type: string; text?: string; image_url?: { url: string } }[] = [
      {
        type: "text",
        text: `Tu es expert sinistre automobile pour GoRide (location Afrique de l'Ouest).
Compare les photos de RETOUR aux photos de PRISE EN MAIN.
Dommages déjà connus au départ : ${knownTitles}.

Réponds UNIQUEMENT en JSON :
{
  "summary": "phrase courte",
  "confidence": 0-1,
  "damages": [
    {
      "title": "...",
      "description": "...",
      "location": "pare-chocs avant|porte conducteur|...",
      "severity": "leger|modere|majeur",
      "isNew": true,
      "confidence": 0-1
    }
  ]
}
Ne signale que les dommages NOUVEAUX ou aggravés. Maximum 5 entrées.`,
      },
    ];

    for (const url of pickupUrls) {
      imageContent.push({ type: "text", text: "Photo prise en main (référence) :" });
      imageContent.push({ type: "image_url", image_url: { url } });
    }
    for (const url of returnUrls) {
      imageContent.push({ type: "text", text: "Photo retour :" });
      imageContent.push({ type: "image_url", image_url: { url } });
    }

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.CHECKOUT_OPENAI_MODEL ?? process.env.IDENTITY_OPENAI_MODEL ?? "gpt-4o-mini",
        max_tokens: 800,
        messages: [{ role: "user", content: imageContent }],
      }),
    });

    if (!res.ok) {
      return heuristicAnalysis(params.bookingId, params.returnPhotoPaths.length, []);
    }

    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const raw = json.choices?.[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim()) as {
      summary?: string;
      confidence?: number;
      damages?: {
        title: string;
        description?: string;
        location?: string;
        severity?: string;
        isNew?: boolean;
        confidence?: number;
      }[];
    };

    const damages: DetectedDamage[] = (parsed.damages ?? [])
      .filter((d) => d.isNew !== false)
      .slice(0, 5)
      .map((d, i) => {
        const severity: VehicleDamageSeverity =
          d.severity === "modere" || d.severity === "majeur" ? d.severity : "leger";
        return {
          id: `ai-${i}-${Date.now()}`,
          title: d.title,
          description: d.description ?? "",
          location: d.location,
          severity,
          estimatedCost: SEVERITY_COST[severity],
          isNew: true,
          confidence: d.confidence ?? 0.75,
        };
      });

    return {
      damages,
      summary: parsed.summary ?? (damages.length ? "Anomalies détectées." : "État conforme."),
      source: "openai",
      confidence: parsed.confidence ?? 0.8,
    };
  } catch (e) {
    console.warn("[checkout/damage-ai]", e);
    return heuristicAnalysis(params.bookingId, params.returnPhotoPaths.length, []);
  }
}
