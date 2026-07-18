import type { FooterEditableConfig } from "@/lib/admin/footer-settings";
import { DEFAULT_PUBLIC_FOOTER } from "@/lib/public/footer";

export type PlatformEditableConfig = {
  depositRatePercent: number;
  vatRatePercent: number;
  currency: string;
  fuelPackagePerHour: number;
  chauffeurPricePerHour: number;
  chauffeurPricePerDay: number;
  fixedChargesMonthly: number;
  amortizationMonthly: number;
  appName: string;
  logoUrl: string | null;
  logoAccentText: string | null;
  faviconUrl: string | null;
  footer: FooterEditableConfig;
  updatedAt: string;
  updatedByEmail: string | null;
};

export const DEFAULT_FOOTER_EDITABLE: FooterEditableConfig = {
  tagline: DEFAULT_PUBLIC_FOOTER.tagline,
  address: DEFAULT_PUBLIC_FOOTER.address,
  phone: DEFAULT_PUBLIC_FOOTER.phone,
  email: DEFAULT_PUBLIC_FOOTER.email,
  copyrightSuffix: DEFAULT_PUBLIC_FOOTER.copyrightSuffix,
  socialInstagram: null,
  socialFacebook: null,
  socialLinkedin: null,
  socialYoutube: null,
};

export type PlatformSettingsSection = "identity" | "business";

export const PLATFORM_SETTINGS_SECTIONS: PlatformSettingsSection[] = ["identity", "business"];

export const PLATFORM_SETTINGS_SECTION_LABELS: Record<PlatformSettingsSection, string> = {
  identity: "Identité & marque",
  business: "Règles métier & tarifs",
};

export const PLATFORM_SETTINGS_SECTION_HINTS: Record<PlatformSettingsSection, string> = {
  identity: "Nom, logo et icône de l'onglet (favicon) — téléversement ou URL.",
  business: "Acompte, TVA, devise, options réservation et charges admin.",
};

export const OPEN_PLATFORM_SETTINGS_EDITOR_EVENT = "goride-open-platform-settings-editor";

export function openPlatformSettingsEditor(section?: PlatformSettingsSection) {
  window.dispatchEvent(
    new CustomEvent(OPEN_PLATFORM_SETTINGS_EDITOR_EVENT, {
      detail: { section },
    }),
  );
}
