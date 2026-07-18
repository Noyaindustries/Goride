import { getPlatformConfig } from "@/lib/admin/platform-config";
import { getSiteContact } from "@/lib/public/site-contact";

/**
 * Identité légale affichée sur les pages juridiques.
 * Adresse, téléphone et e-mail proviennent des paramètres admin (pied de page).
 */
export type LegalCompanyInfo = {
  appName: string;
  legalName: string;
  legalForm: string;
  shareCapital: string;
  rccm: string;
  taxId: string;
  address: string;
  phone: string;
  email: string;
  publisher: string;
  hostName: string;
  hostAddress: string;
  dpoEmail: string;
  jurisdiction: string;
  applicableLaw: string;
};

export async function getLegalCompanyInfo(): Promise<LegalCompanyInfo> {
  const [cfg, contact] = await Promise.all([getPlatformConfig(), getSiteContact()]);
  return {
    appName: cfg.appName?.trim() || process.env.NEXT_PUBLIC_APP_NAME?.trim() || "GoRide",
    legalName: process.env.LEGAL_COMPANY_NAME?.trim() || "GoRide SARL",
    legalForm:
      process.env.LEGAL_FORM?.trim() ||
      "Société à responsabilité limitée (SARL)",
    shareCapital:
      process.env.LEGAL_SHARE_CAPITAL?.trim() || "[Capital social — à renseigner]",
    rccm:
      process.env.LEGAL_RCCM?.trim() ||
      "[RCCM — Registre du Commerce et du Crédit Mobilier, à renseigner]",
    taxId:
      process.env.LEGAL_TAX_ID?.trim() ||
      "[Numéro de Compte Contribuable (NCC) — à renseigner]",
    address: contact.address,
    phone: contact.phone,
    email: contact.email,
    publisher:
      process.env.LEGAL_PUBLISHER?.trim() || "Direction de la publication — GoRide",
    hostName:
      process.env.LEGAL_HOST_NAME?.trim() || "[Nom de l'hébergeur — à renseigner]",
    hostAddress:
      process.env.LEGAL_HOST_ADDRESS?.trim() ||
      "[Adresse de l'hébergeur — à renseigner]",
    dpoEmail: process.env.LEGAL_DPO_EMAIL?.trim() || "dpo@goride.app",
    jurisdiction:
      process.env.LEGAL_JURISDICTION?.trim() ||
      "tribunaux compétents d'Abidjan, République de Côte d'Ivoire",
    applicableLaw:
      process.env.LEGAL_APPLICABLE_LAW?.trim() ||
      "droit ivoirien et, le cas échéant, les actes uniformes de l'OHADA applicables",
  };
}

/** Remplace les jetons {{clé}} dans un texte juridique. */
export function interpolateLegalText(
  template: string,
  company: LegalCompanyInfo,
): string {
  const map: Record<string, string> = {
    appName: company.appName,
    legalName: company.legalName,
    legalForm: company.legalForm,
    shareCapital: company.shareCapital,
    rccm: company.rccm,
    taxId: company.taxId,
    address: company.address,
    phone: company.phone,
    email: company.email,
    publisher: company.publisher,
    hostName: company.hostName,
    hostAddress: company.hostAddress,
    dpoEmail: company.dpoEmail,
    jurisdiction: company.jurisdiction,
    applicableLaw: company.applicableLaw,
  };
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => map[key] ?? `[${key}]`);
}
