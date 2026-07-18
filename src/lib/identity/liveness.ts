import { identityAiEnabled } from "@/lib/identity/config";

async function livenessWithOpenAi(selfieBase64: string): Promise<number> {
  const dataUrl = selfieBase64.startsWith("data:") ? selfieBase64 : `data:image/jpeg;base64,${selfieBase64}`;
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.IDENTITY_OPENAI_MODEL ?? "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: 'Analyse si cette image est un selfie "vivant" (personne réelle, pas photo d\'écran). Réponds JSON: {"livenessScore":0-1,"isLive":boolean}',
            },
            { type: "image_url", image_url: { url: dataUrl } },
          ],
        },
      ],
      max_tokens: 120,
    }),
  });

  if (!res.ok) throw new Error("Liveness IA indisponible");
  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const parsed = JSON.parse(json.choices?.[0]?.message?.content ?? "{}") as {
    livenessScore?: number;
    isLive?: boolean;
  };
  if (typeof parsed.livenessScore === "number") return parsed.livenessScore;
  return parsed.isLive ? 0.85 : 0.35;
}

function mockLiveness(selfieBase64: string): number {
  const len = selfieBase64.length;
  if (len < 5000) return 0.4;
  const variance = (len % 97) / 100;
  return 0.72 + variance * 0.25;
}

export async function runLiveness(selfieBase64: string): Promise<number> {
  if (identityAiEnabled()) {
    try {
      return await livenessWithOpenAi(selfieBase64);
    } catch (e) {
      console.warn("[identity/liveness] fallback mock:", e);
    }
  }
  return mockLiveness(selfieBase64);
}
