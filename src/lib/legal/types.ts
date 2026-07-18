export type LegalDocumentCategory = "mandatory" | "recommended";

export type LegalSection = {
  id: string;
  title: string;
  /** Paragraphes (séparés par une ligne vide dans le source). */
  paragraphs: string[];
};

export type LegalDocument = {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  category: LegalDocumentCategory;
  lastUpdated: string;
  version?: string;
  sections: LegalSection[];
};
