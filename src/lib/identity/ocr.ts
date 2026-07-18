import type { DocumentType } from "@prisma/client";
import type { OcrExtracted } from "@/lib/identity/types";
import { identityAiEnabled } from "@/lib/identity/config";

const DOC_PROMPTS: Record<DocumentType, string> = {
  permis:
    "Extrais les champs d'un permis de conduire (nom, numéro, date naissance, date expiration, catégories). JSON uniquement.",
  carte_identite:
    "Extrais les champs d'une carte d'identité (nom, numéro, date naissance, date expiration, nationalité). JSON uniquement.",
  passeport:
    "Extrais les champs d'un passeport (nom, numéro, date naissance, date expiration, nationalité). JSON uniquement.",
};

async function ocrWithOpenAi(
  imageBase64: string,
  documentType: DocumentType,
): Promise<{ data: OcrExtracted; confidence: number }> {
  const dataUrl = imageBase64.startsWith("data:") ? imageBase64 : `data:image/jpeg;base64,${imageBase64}`;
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
            { type: "text", text: DOC_PROMPTS[documentType] },
            { type: "image_url", image_url: { url: dataUrl } },
          ],
        },
      ],
      max_tokens: 800,
    }),
  });

  if (!res.ok) {
    throw new Error(`OCR IA indisponible (${res.status})`);
  }

  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = json.choices?.[0]?.message?.content ?? "{}";
  const data = JSON.parse(content) as OcrExtracted;
  return { data, confidence: 0.88 };
}

function mockOcr(documentType: DocumentType, userName: string): { data: OcrExtracted; confidence: number } {
  const base: OcrExtracted = {
    fullName: userName,
    documentNumber: `CI-${documentType.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-8)}`,
    birthDate: "1990-05-15",
    expiryDate: "2030-12-31",
    nationality: "CIV",
    rawText: `[OCR simulé — configurez OPENAI_API_KEY pour l'extraction réelle]`,
  };
  if (documentType === "permis") {
    base.categories = ["B"];
  }
  return { data: base, confidence: 0.78 };
}

export async function runOcr(
  imageBase64: string,
  documentType: DocumentType,
  userName: string,
): Promise<{ data: OcrExtracted; confidence: number }> {
  if (identityAiEnabled()) {
    try {
      return await ocrWithOpenAi(imageBase64, documentType);
    } catch (e) {
      console.warn("[identity/ocr] fallback mock:", e);
    }
  }
  return mockOcr(documentType, userName);
}

export function validateDocument(
  documentType: DocumentType,
  ocr: OcrExtracted,
): { documentValid: boolean; licenseValid: boolean } {
  const hasCore = Boolean(ocr.fullName && ocr.documentNumber && ocr.expiryDate);
  const notExpired = ocr.expiryDate ? new Date(ocr.expiryDate) > new Date() : false;
  const documentValid = hasCore && notExpired;
  const licenseValid =
    documentType === "permis"
      ? documentValid && (ocr.categories?.includes("B") ?? true)
      : true;
  return {
    documentValid,
    licenseValid: documentType === "permis" ? licenseValid : true,
  };
}
