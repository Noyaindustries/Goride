import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { buildPlatformSettings } from "@/lib/admin/platform-settings";
import { footerEditableFromConfig } from "@/lib/admin/footer-settings";
import { getPlatformConfig, updatePlatformConfig } from "@/lib/admin/platform-config";
import { prisma } from "@/lib/prisma";

function editableFromConfig(config: Awaited<ReturnType<typeof getPlatformConfig>>) {
  return {
    depositRatePercent: config.depositRatePercent,
    vatRatePercent: config.vatRatePercent,
    currency: config.currency,
    fuelPackagePerHour: config.fuelPackagePerHour,
    chauffeurPricePerHour: config.chauffeurPricePerHour,
    chauffeurPricePerDay: config.chauffeurPricePerDay,
    fixedChargesMonthly: config.fixedChargesMonthly,
    amortizationMonthly: config.amortizationMonthly,
    appName: config.appName,
    logoUrl: config.logoUrl,
    logoAccentText: config.logoAccentText,
    faviconUrl: config.faviconUrl,
    footer: footerEditableFromConfig(config),
    updatedAt: config.updatedAt.toISOString(),
    updatedByEmail: config.updatedByEmail,
  };
}

export async function GET() {
  try {
    await requireAdmin();
    const [cityRows, vehicleCount, campaignCount, config] = await Promise.all([
      prisma.vehicle.findMany({ select: { city: true }, distinct: ["city"] }),
      prisma.vehicle.count(),
      prisma.promoCampaign.count(),
      getPlatformConfig(),
    ]);

    return NextResponse.json({
      ...(await buildPlatformSettings()),
      counts: {
        agencies: cityRows.length,
        cities: cityRows.length,
        vehicles: vehicleCount,
        campaigns: campaignCount,
      },
      editable: editableFromConfig(config),
    });
  } catch {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = (await request.json()) as {
      depositRatePercent?: number;
      vatRatePercent?: number;
      currency?: string;
      fuelPackagePerHour?: number;
      chauffeurPricePerHour?: number;
      chauffeurPricePerDay?: number;
      fixedChargesMonthly?: number;
      amortizationMonthly?: number;
      appName?: string;
      logoUrl?: string | null;
      logoAccentText?: string | null;
      faviconUrl?: string | null;
      footer?: {
        tagline?: string;
        address?: string;
        phone?: string;
        email?: string;
        copyrightSuffix?: string;
        socialInstagram?: string | null;
        socialFacebook?: string | null;
        socialLinkedin?: string | null;
        socialYoutube?: string | null;
      };
      footerTagline?: string;
      footerAddress?: string;
      footerPhone?: string;
      footerEmail?: string;
      footerCopyrightSuffix?: string;
      footerSocialInstagram?: string | null;
      footerSocialFacebook?: string | null;
      footerSocialLinkedin?: string | null;
      footerSocialYoutube?: string | null;
    };

    const footerPatch = body.footer
      ? {
          footerTagline: body.footer.tagline,
          footerAddress: body.footer.address,
          footerPhone: body.footer.phone,
          footerEmail: body.footer.email,
          footerCopyrightSuffix: body.footer.copyrightSuffix,
          footerSocialInstagram: body.footer.socialInstagram,
          footerSocialFacebook: body.footer.socialFacebook,
          footerSocialLinkedin: body.footer.socialLinkedin,
          footerSocialYoutube: body.footer.socialYoutube,
        }
      : {
          footerTagline: body.footerTagline,
          footerAddress: body.footerAddress,
          footerPhone: body.footerPhone,
          footerEmail: body.footerEmail,
          footerCopyrightSuffix: body.footerCopyrightSuffix,
          footerSocialInstagram: body.footerSocialInstagram,
          footerSocialFacebook: body.footerSocialFacebook,
          footerSocialLinkedin: body.footerSocialLinkedin,
          footerSocialYoutube: body.footerSocialYoutube,
        };

    const updated = await updatePlatformConfig(
      {
        depositRatePercent: body.depositRatePercent,
        vatRatePercent: body.vatRatePercent,
        currency: body.currency?.trim().toUpperCase(),
        fuelPackagePerHour: body.fuelPackagePerHour,
        chauffeurPricePerHour: body.chauffeurPricePerHour,
        chauffeurPricePerDay: body.chauffeurPricePerDay,
        fixedChargesMonthly: body.fixedChargesMonthly,
        amortizationMonthly: body.amortizationMonthly,
        appName: body.appName?.trim(),
        logoUrl: body.logoUrl === "" ? null : body.logoUrl,
        logoAccentText: body.logoAccentText === "" ? null : body.logoAccentText,
        faviconUrl: body.faviconUrl === "" ? null : body.faviconUrl,
        ...footerPatch,
      },
      admin.email,
    );

    revalidatePath("/api/public/branding");
    revalidatePath("/manifest.webmanifest");
    revalidatePath("/favicon.ico");

    return NextResponse.json({
      ok: true,
      editable: editableFromConfig(updated),
      settings: await buildPlatformSettings(),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Enregistrement impossible";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
