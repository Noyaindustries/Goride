import { getPlatformConfig } from "@/lib/admin/platform-config";

export type PublicFooter = {
  tagline: string;
  address: string;
  phone: string;
  email: string;
  copyrightSuffix: string;
  social: {
    instagram: string | null;
    facebook: string | null;
    linkedin: string | null;
    youtube: string | null;
  };
};

export const DEFAULT_PUBLIC_FOOTER: PublicFooter = {
  tagline:
    "Solution de location de véhicules pour particuliers et entreprises en Côte d'Ivoire. Flotte contrôlée, réservation en ligne, paiement sécurisé et support dédié 24h/24.",
  address: "Abidjan — Cocody Riviera Triangle, Côte d'Ivoire",
  phone: "+225 07 00 00 00 00",
  email: "contact@goride.app",
  copyrightSuffix: "Tous droits réservés. Édité par GoRide SARL — Abidjan, Côte d'Ivoire.",
  social: {
    instagram: null,
    facebook: null,
    linkedin: null,
    youtube: null,
  },
};

export function footerPhoneTelHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  return digits ? `tel:${digits}` : "#";
}

export async function getPublicFooter(): Promise<PublicFooter> {
  const cfg = await getPlatformConfig();
  return {
    tagline: cfg.footerTagline?.trim() || DEFAULT_PUBLIC_FOOTER.tagline,
    address: cfg.footerAddress?.trim() || DEFAULT_PUBLIC_FOOTER.address,
    phone: cfg.footerPhone?.trim() || DEFAULT_PUBLIC_FOOTER.phone,
    email: cfg.footerEmail?.trim() || DEFAULT_PUBLIC_FOOTER.email,
    copyrightSuffix: cfg.footerCopyrightSuffix?.trim() || DEFAULT_PUBLIC_FOOTER.copyrightSuffix,
    social: {
      instagram: cfg.footerSocialInstagram?.trim() || null,
      facebook: cfg.footerSocialFacebook?.trim() || null,
      linkedin: cfg.footerSocialLinkedin?.trim() || null,
      youtube: cfg.footerSocialYoutube?.trim() || null,
    },
  };
}
