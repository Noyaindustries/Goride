import { getPlatformConfig } from "@/lib/admin/platform-config";
import { DEFAULT_PUBLIC_FOOTER } from "@/lib/public/footer";

export type SiteContact = {
  address: string;
  phone: string;
  email: string;
};

/** Coordonnées publiques (pied de page, support, mentions légales). */
export async function getSiteContact(): Promise<SiteContact> {
  const cfg = await getPlatformConfig();
  return {
    address: cfg.footerAddress?.trim() || DEFAULT_PUBLIC_FOOTER.address,
    phone: cfg.footerPhone?.trim() || DEFAULT_PUBLIC_FOOTER.phone,
    email: cfg.footerEmail?.trim() || DEFAULT_PUBLIC_FOOTER.email,
  };
}
