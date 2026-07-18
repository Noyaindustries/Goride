export type PrivacyConsent = {
  marketing: boolean;
  analytics: boolean;
  ccpaDoNotSell: boolean;
  gdprLawfulBasis: string;
  termsVersion: string;
  privacyVersion: string;
};

export type PrivacyPolicyMeta = {
  termsVersion: string;
  privacyVersion: string;
  gdpr: {
    controller: string;
    dpoEmail: string;
    lawfulBases: string[];
    retentionDays: number;
  };
  ccpa: {
    categoriesCollected: string[];
    doNotSellSupported: boolean;
  };
};

export const GDPR_RIGHTS = [
  {
    id: "access",
    icon: "fa-eye",
    title: "Accès",
    desc: "Consulter les données que nous détenons sur vous.",
    action: "export" as const,
  },
  {
    id: "portability",
    icon: "fa-download",
    title: "Portabilité",
    desc: "Télécharger une copie structurée de vos données.",
    action: "export" as const,
  },
  {
    id: "rectification",
    icon: "fa-pen",
    title: "Rectification",
    desc: "Mettre à jour votre profil, identité et coordonnées.",
    action: "profile" as const,
  },
  {
    id: "erasure",
    icon: "fa-trash",
    title: "Effacement",
    desc: "Demander la suppression de votre compte.",
    action: "delete" as const,
  },
  {
    id: "opposition",
    icon: "fa-ban",
    title: "Opposition",
    desc: "Refuser le marketing ou la vente de données (CCPA).",
    action: "consent" as const,
  },
];

export const DATA_CATEGORY_LABELS: Record<string, string> = {
  identifiers: "Identifiants (nom, e-mail, téléphone)",
  commercial: "Données commerciales (réservations, paiements)",
  geolocation: "Géolocalisation (prise en charge, alertes)",
  biometric_kyc: "Données biométriques / KYC",
};

export async function fetchPrivacyConsent(): Promise<PrivacyConsent | null> {
  const res = await fetch("/api/privacy/consent");
  if (!res.ok) return null;
  return (await res.json()) as PrivacyConsent;
}

export async function fetchPrivacyPolicy(): Promise<PrivacyPolicyMeta | null> {
  const res = await fetch("/api/privacy/policy");
  if (!res.ok) return null;
  return (await res.json()) as PrivacyPolicyMeta;
}

export function consentSummary(consent: PrivacyConsent | null) {
  if (!consent) return { active: 0, total: 3, ccpaProtected: false };
  const flags = [consent.marketing, consent.analytics, consent.ccpaDoNotSell];
  return {
    active: flags.filter(Boolean).length,
    total: flags.length,
    ccpaProtected: consent.ccpaDoNotSell,
    marketingOff: !consent.marketing,
    analyticsOff: !consent.analytics,
  };
}

export function downloadJsonExport(json: string, filename?: string) {
  const blob = new Blob([json], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename ?? `goride-donnees-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
