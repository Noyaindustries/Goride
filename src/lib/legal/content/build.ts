import { getLegalCompanyInfo, interpolateLegalText } from "@/lib/legal/company";
import type { LegalDocument, LegalSection } from "@/lib/legal/types";

/** Enregistre la structure du document (les jetons {{…}} sont résolus à la lecture). */
export function buildLegalDocument(
  doc: Omit<LegalDocument, "sections"> & { sections: LegalSection[] },
): LegalDocument {
  return {
    ...doc,
    sections: doc.sections.map((s) => ({
      id: s.id,
      title: s.title,
      paragraphs: [...s.paragraphs],
    })),
  };
}

export async function resolveLegalDocument(doc: LegalDocument): Promise<LegalDocument> {
  const company = await getLegalCompanyInfo();
  return {
    ...doc,
    sections: doc.sections.map((s) => ({
      id: s.id,
      title: s.title,
      paragraphs: s.paragraphs.map((p) => interpolateLegalText(p, company)),
    })),
  };
}
