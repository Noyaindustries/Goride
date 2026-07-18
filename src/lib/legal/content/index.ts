import type { LegalDocument } from "@/lib/legal/types";
import { resolveLegalDocument } from "@/lib/legal/content/build";
import { mentionsLegales } from "@/lib/legal/content/mentions-legales";
import { conditionsLocation } from "@/lib/legal/content/conditions-location";
import { conditionsUtilisation } from "@/lib/legal/content/conditions-utilisation";
import { politiqueConfidentialite } from "@/lib/legal/content/politique-confidentialite";
import { politiqueCookies } from "@/lib/legal/content/politique-cookies";
import { politiqueAnnulation } from "@/lib/legal/content/politique-annulation";
import { politiqueAssurance } from "@/lib/legal/content/politique-assurance";
import { clauseResponsabilite } from "@/lib/legal/content/clause-responsabilite";
import { politiquePaiement } from "@/lib/legal/content/politique-paiement";

const ALL_DOCUMENTS: LegalDocument[] = [
  mentionsLegales,
  conditionsLocation,
  conditionsUtilisation,
  politiqueConfidentialite,
  politiqueCookies,
  politiqueAnnulation,
  politiqueAssurance,
  clauseResponsabilite,
  politiquePaiement,
];

export function getAllLegalDocuments(): LegalDocument[] {
  return ALL_DOCUMENTS;
}

export function getLegalDocumentTemplateBySlug(slug: string): LegalDocument | undefined {
  return ALL_DOCUMENTS.find((d) => d.slug === slug);
}

export async function getLegalDocumentBySlug(slug: string): Promise<LegalDocument | undefined> {
  const template = getLegalDocumentTemplateBySlug(slug);
  if (!template) return undefined;
  return resolveLegalDocument(template);
}

export const LEGAL_DOCUMENT_SLUGS = ALL_DOCUMENTS.map((d) => d.slug);
