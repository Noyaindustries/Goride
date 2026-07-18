import { getAllLegalDocuments, getLegalDocumentBySlug } from "@/lib/legal/content";
import type { LegalDocument, LegalDocumentCategory } from "@/lib/legal/types";

export type LegalNavItem = {
  slug: string;
  shortTitle: string;
  category: LegalDocumentCategory;
};

export function getLegalNavItems(): LegalNavItem[] {
  return getAllLegalDocuments().map((d) => ({
    slug: d.slug,
    shortTitle: d.shortTitle,
    category: d.category,
  }));
}

export function getLegalDocumentsByCategory(
  category: LegalDocumentCategory,
): LegalDocument[] {
  return getAllLegalDocuments().filter((d) => d.category === category);
}

export { getLegalDocumentBySlug, getAllLegalDocuments };
