import { TRAVEL_ZONE_OPTIONS } from "@/lib/booking-options";
import { getPlatformConfig } from "@/lib/admin/platform-config";

export type PlatformSettingsSnapshot = {
  generatedAt: string;
  integrations: {
    database: boolean;
    auth: boolean;
    stripe: boolean;
    stripeWebhook: boolean;
    openai: boolean;
    siteUrl: string | null;
    adminCount: number;
  };
  booking: {
    depositRatePercent: number;
    chauffeurPricePerHour: number;
    chauffeurPricePerDay: number;
    travelZones: string[];
    rentalTypes: string[];
  };
  finance: {
    vatRatePercent: number;
    currency: string;
  };
};

export async function buildPlatformSettings(): Promise<PlatformSettingsSnapshot> {
  const adminEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);

  const config = await getPlatformConfig();

  return {
    generatedAt: new Date().toISOString(),
    integrations: {
      database: Boolean(process.env.DATABASE_URL),
      auth: Boolean(process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 16),
      stripe: Boolean(process.env.STRIPE_SECRET_KEY?.trim()),
      stripeWebhook: Boolean(process.env.STRIPE_WEBHOOK_SECRET?.trim()),
      openai: Boolean(process.env.OPENAI_API_KEY?.trim()),
      siteUrl: process.env.SITE_URL?.trim() || null,
      adminCount: adminEmails.length,
    },
    booking: {
      depositRatePercent: config.depositRatePercent,
      chauffeurPricePerHour: config.chauffeurPricePerHour,
      chauffeurPricePerDay: config.chauffeurPricePerDay,
      travelZones: TRAVEL_ZONE_OPTIONS.map((z) => z.label),
      rentalTypes: ["Par horaire", "Journalière"],
    },
    finance: {
      vatRatePercent: config.vatRatePercent,
      currency: config.currency,
    },
  };
}
