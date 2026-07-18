import { AuditAction } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { DEFAULT_APP_NAME, DEFAULT_LOGO_ACCENT } from "@/lib/public/brand";
import { DEFAULT_PUBLIC_FOOTER } from "@/lib/public/footer";

export const PLATFORM_CONFIG_ID = "default";

export type FooterConfigFields = {
  footerTagline: string;
  footerAddress: string;
  footerPhone: string;
  footerEmail: string;
  footerCopyrightSuffix: string;
  footerSocialInstagram: string | null;
  footerSocialFacebook: string | null;
  footerSocialLinkedin: string | null;
  footerSocialYoutube: string | null;
};

export type PlatformConfigRecord = {
  id: string;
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
} & FooterConfigFields & {
  updatedAt: Date;
  updatedByEmail: string | null;
};

export type PlatformConfigUpdate = Partial<{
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
}> &
  Partial<FooterConfigFields>;

const FOOTER_DEFAULTS: FooterConfigFields = {
  footerTagline: DEFAULT_PUBLIC_FOOTER.tagline,
  footerAddress: DEFAULT_PUBLIC_FOOTER.address,
  footerPhone: DEFAULT_PUBLIC_FOOTER.phone,
  footerEmail: DEFAULT_PUBLIC_FOOTER.email,
  footerCopyrightSuffix: DEFAULT_PUBLIC_FOOTER.copyrightSuffix,
  footerSocialInstagram: DEFAULT_PUBLIC_FOOTER.social.instagram,
  footerSocialFacebook: DEFAULT_PUBLIC_FOOTER.social.facebook,
  footerSocialLinkedin: DEFAULT_PUBLIC_FOOTER.social.linkedin,
  footerSocialYoutube: DEFAULT_PUBLIC_FOOTER.social.youtube,
};

const DEFAULTS: Omit<PlatformConfigRecord, "updatedAt" | "updatedByEmail"> = {
  id: PLATFORM_CONFIG_ID,
  depositRatePercent: 30,
  vatRatePercent: Number(process.env.ADMIN_VAT_RATE ?? "18"),
  currency: "XOF",
  fuelPackagePerHour: 3_000,
  chauffeurPricePerHour: Number(process.env.CHAUFFEUR_PRICE_PER_HOUR ?? "25000"),
  chauffeurPricePerDay: Number(process.env.CHAUFFEUR_PRICE_PER_DAY ?? "180000"),
  fixedChargesMonthly: Number(process.env.ADMIN_FIXED_CHARGES_MONTHLY ?? "42600000"),
  amortizationMonthly: Number(process.env.ADMIN_AMORTIZATION_MONTHLY ?? "18900000"),
  appName: DEFAULT_APP_NAME,
  logoUrl: null,
  logoAccentText: DEFAULT_LOGO_ACCENT,
  faviconUrl: null,
  ...FOOTER_DEFAULTS,
};

let cache: PlatformConfigRecord | null = null;
let cacheAt = 0;
const CACHE_MS = 30_000;

function envFallback(): PlatformConfigRecord {
  return {
    ...DEFAULTS,
    updatedAt: new Date(),
    updatedByEmail: null,
  };
}

export async function getPlatformConfig(force = false): Promise<PlatformConfigRecord> {
  if (!force && cache && Date.now() - cacheAt < CACHE_MS) {
    return cache;
  }

  try {
    let row = await prisma.platformConfig.findUnique({
      where: { id: PLATFORM_CONFIG_ID },
    });
    if (!row) {
      row = await prisma.platformConfig.create({
        data: {
          id: PLATFORM_CONFIG_ID,
          depositRatePercent: DEFAULTS.depositRatePercent,
          vatRatePercent: DEFAULTS.vatRatePercent,
          currency: DEFAULTS.currency,
          fuelPackagePerHour: DEFAULTS.fuelPackagePerHour,
          chauffeurPricePerHour: DEFAULTS.chauffeurPricePerHour,
          chauffeurPricePerDay: DEFAULTS.chauffeurPricePerDay,
          fixedChargesMonthly: DEFAULTS.fixedChargesMonthly,
          amortizationMonthly: DEFAULTS.amortizationMonthly,
          appName: DEFAULTS.appName,
          logoAccentText: DEFAULTS.logoAccentText,
        },
      });
    }
    const merged: PlatformConfigRecord = {
      ...DEFAULTS,
      ...row,
      id: row.id,
      appName: row.appName?.trim() || DEFAULTS.appName,
      logoUrl: row.logoUrl ?? null,
      logoAccentText: row.logoAccentText ?? DEFAULTS.logoAccentText,
      faviconUrl: row.faviconUrl ?? null,
      footerTagline: row.footerTagline?.trim() || DEFAULTS.footerTagline,
      footerAddress: row.footerAddress?.trim() || DEFAULTS.footerAddress,
      footerPhone: row.footerPhone?.trim() || DEFAULTS.footerPhone,
      footerEmail: row.footerEmail?.trim() || DEFAULTS.footerEmail,
      footerCopyrightSuffix: row.footerCopyrightSuffix?.trim() || DEFAULTS.footerCopyrightSuffix,
      footerSocialInstagram: row.footerSocialInstagram?.trim() || null,
      footerSocialFacebook: row.footerSocialFacebook?.trim() || null,
      footerSocialLinkedin: row.footerSocialLinkedin?.trim() || null,
      footerSocialYoutube: row.footerSocialYoutube?.trim() || null,
      updatedAt: row.updatedAt,
      updatedByEmail: row.updatedByEmail,
    };
    cache = merged;
    cacheAt = Date.now();
    return merged;
  } catch {
    return envFallback();
  }
}

export function invalidatePlatformConfigCache() {
  cache = null;
  cacheAt = 0;
}

function normalizeOptionalUrl(value: string | null | undefined): string | null {
  if (value == null) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (!["http:", "https:"].includes(url.protocol)) {
      throw new Error("Protocole invalide");
    }
    return url.toString();
  } catch {
    throw new Error("URL invalide (http ou https requis).");
  }
}

function validateFooterPatch(patch: PlatformConfigUpdate) {
  if (patch.footerTagline != null && patch.footerTagline.trim().length < 10) {
    throw new Error("Description du pied de page trop courte.");
  }
  if (patch.footerAddress != null && patch.footerAddress.trim().length < 3) {
    throw new Error("Adresse du pied de page invalide.");
  }
  if (patch.footerPhone != null && patch.footerPhone.trim().length < 6) {
    throw new Error("Téléphone du pied de page invalide.");
  }
  if (patch.footerEmail != null) {
    const email = patch.footerEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("E-mail du pied de page invalide.");
    }
  }
  if (patch.footerCopyrightSuffix != null && patch.footerCopyrightSuffix.trim().length < 5) {
    throw new Error("Mention légale du pied de page trop courte.");
  }
}

export async function updatePlatformConfig(
  patch: PlatformConfigUpdate,
  actorEmail: string,
): Promise<PlatformConfigRecord> {
  if (patch.depositRatePercent != null && (patch.depositRatePercent < 0 || patch.depositRatePercent > 100)) {
    throw new Error("Acompte invalide (0–100 %)");
  }
  if (patch.vatRatePercent != null && (patch.vatRatePercent < 0 || patch.vatRatePercent > 100)) {
    throw new Error("TVA invalide (0–100 %)");
  }
  if (patch.currency != null && patch.currency.trim().length !== 3) {
    throw new Error("Devise ISO à 3 lettres requise");
  }
  if (patch.chauffeurPricePerHour != null && patch.chauffeurPricePerHour < 0) {
    throw new Error("Tarif chauffeur / h invalide");
  }
  if (patch.chauffeurPricePerDay != null && patch.chauffeurPricePerDay < 0) {
    throw new Error("Tarif chauffeur / jour invalide");
  }
  if (patch.appName != null && patch.appName.trim().length < 2) {
    throw new Error("Nom de l'application trop court.");
  }

  validateFooterPatch(patch);

  const footerSocialPatch: Partial<FooterConfigFields> = {};
  if (patch.footerSocialInstagram !== undefined) {
    footerSocialPatch.footerSocialInstagram = normalizeOptionalUrl(patch.footerSocialInstagram);
  }
  if (patch.footerSocialFacebook !== undefined) {
    footerSocialPatch.footerSocialFacebook = normalizeOptionalUrl(patch.footerSocialFacebook);
  }
  if (patch.footerSocialLinkedin !== undefined) {
    footerSocialPatch.footerSocialLinkedin = normalizeOptionalUrl(patch.footerSocialLinkedin);
  }
  if (patch.footerSocialYoutube !== undefined) {
    footerSocialPatch.footerSocialYoutube = normalizeOptionalUrl(patch.footerSocialYoutube);
  }

  const normalizedPatch: PlatformConfigUpdate = {
    ...patch,
    ...footerSocialPatch,
    footerTagline: patch.footerTagline?.trim(),
    footerAddress: patch.footerAddress?.trim(),
    footerPhone: patch.footerPhone?.trim(),
    footerEmail: patch.footerEmail?.trim(),
    footerCopyrightSuffix: patch.footerCopyrightSuffix?.trim(),
  };

  await getPlatformConfig(true);

  const updated = await prisma.platformConfig.upsert({
    where: { id: PLATFORM_CONFIG_ID },
    create: {
      ...DEFAULTS,
      ...normalizedPatch,
      updatedByEmail: actorEmail,
    },
    update: {
      ...normalizedPatch,
      updatedByEmail: actorEmail,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorEmail,
      action: AuditAction.admin_action,
      resource: "platform_config",
      resourceId: PLATFORM_CONFIG_ID,
      metadata: { type: "platform_config_updated", patch },
      success: true,
    },
  });

  invalidatePlatformConfigCache();
  cache = updated;
  cacheAt = Date.now();
  return updated;
}

export async function getDepositRate(): Promise<number> {
  const cfg = await getPlatformConfig();
  return cfg.depositRatePercent / 100;
}

export async function getFuelPackagePerHour(): Promise<number> {
  const cfg = await getPlatformConfig();
  return cfg.fuelPackagePerHour;
}

export async function getChauffeurRates(): Promise<{
  pricePerHour: number;
  pricePerDay: number;
}> {
  const cfg = await getPlatformConfig();
  return {
    pricePerHour: cfg.chauffeurPricePerHour,
    pricePerDay: cfg.chauffeurPricePerDay,
  };
}
