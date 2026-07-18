import { identityAiEnabled } from "@/lib/identity/config";

async function faceMatchWithOpenAi(documentBase64: string, selfieBase64: string): Promise<number> {
  const docUrl = documentBase64.startsWith("data:") ? documentBase64 : `data:image/jpeg;base64,${documentBase64}`;
  const selfieUrl = selfieBase64.startsWith("data:") ? selfieBase64 : `data:image/jpeg;base64,${selfieBase64}`;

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
              text: "Compare si la même personne apparaît sur le document (image 1) et le selfie (image 2). JSON: {\"matchScore\":0-1}",
            },
            { type: "image_url", image_url: { url: docUrl } },
            { type: "image_url", image_url: { url: selfieUrl } },
          ],
        },
      ],
      max_tokens: 80,
    }),
  });

  if (!res.ok) throw new Error("Face match IA indisponible");
  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const parsed = JSON.parse(json.choices?.[0]?.message?.content ?? "{}") as { matchScore?: number };
  return typeof parsed.matchScore === "number" ? parsed.matchScore : 0.5;
}

function mockFaceMatch(documentBase64: string, selfieBase64: string): number {
  const a = documentBase64.length;
  const b = selfieBase64.length;
  const diff = Math.abs(a - b) / Math.max(a, b, 1);
  return Math.max(0.55, Math.min(0.96, 0.9 - diff * 0.3));
}

export async function runFaceMatch(documentBase64: string, selfieBase64: string): Promise<number> {
  if (identityAiEnabled()) {
    try {
      return await faceMatchWithOpenAi(documentBase64, selfieBase64);
    } catch (e) {
      console.warn("[identity/face-match] fallback mock:", e);
    }
  }
  return mockFaceMatch(documentBase64, selfieBase64);
}
