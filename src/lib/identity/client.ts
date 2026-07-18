export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Lecture du fichier impossible"));
    reader.readAsDataURL(file);
  });
}

export const DOCUMENT_LABELS: Record<string, string> = {
  permis: "Permis de conduire",
  carte_identite: "Carte d'identité",
  passeport: "Passeport",
};

export const STATUS_LABELS: Record<string, string> = {
  non_verifie: "Non vérifié",
  en_cours: "En cours d'analyse",
  verifie: "Vérifié",
  rejete: "Refusé",
};

export const CHECK_LABELS: Record<string, string> = {
  ocr: "Lecture du document (OCR)",
  document_validity: "Validité du document",
  license: "Permis de conduire",
  liveness: "Détection de vie (selfie)",
  face_match: "Correspondance visage",
  credit: "Score de crédit",
  address: "Adresse déclarée",
};

export const CREDIT_BAND_LABELS: Record<string, string> = {
  faible: "Faible",
  moyen: "Moyen",
  bon: "Bon",
  excellent: "Excellent",
};

export type IdentityStatusPayload = {
  identityStatus: string;
  licenseVerified: boolean;
  creditScore: number | null;
  creditScoreBand: string | null;
  addressVerified: boolean;
  address: {
    line: string | null;
    city: string | null;
    postalCode: string | null;
    country: string | null;
  };
  aiEnabled: boolean;
  latest: {
    id: string;
    documentType: string;
    status: string;
    overallScore: number | null;
    livenessScore: number | null;
    faceMatchScore: number | null;
    ocrConfidence: number | null;
    submittedAt: string;
    verifiedAt: string | null;
    rejectionReason: string | null;
    checkResults: unknown;
  } | null;
};

export async function fetchIdentityStatus(): Promise<IdentityStatusPayload | null> {
  const res = await fetch("/api/identity/status");
  if (!res.ok) return null;
  return (await res.json()) as IdentityStatusPayload;
}

export function parseCheckResults(raw: unknown): { checkType: string; passed: boolean; score?: number }[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is { checkType: string; passed: boolean; score?: number } =>
      typeof item === "object" &&
      item !== null &&
      "checkType" in item &&
      typeof (item as { checkType: unknown }).checkType === "string" &&
      "passed" in item &&
      typeof (item as { passed: unknown }).passed === "boolean",
  );
}
