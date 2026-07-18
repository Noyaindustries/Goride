import { NextResponse } from "next/server";
import { getPlatformConfig } from "@/lib/admin/platform-config";

/** Paramètres publics (acompte, devise) pour le parcours réservation. */
export async function GET() {
  try {
    const config = await getPlatformConfig();
    return NextResponse.json({
      depositRatePercent: config.depositRatePercent,
      depositRate: config.depositRatePercent / 100,
      currency: config.currency,
      fuelPackagePerHour: config.fuelPackagePerHour,
      chauffeurPricePerHour: config.chauffeurPricePerHour,
      chauffeurPricePerDay: config.chauffeurPricePerDay,
    });
  } catch {
    return NextResponse.json({
      depositRatePercent: 30,
      depositRate: 0.3,
      currency: "XOF",
      fuelPackagePerHour: 3000,
      chauffeurPricePerHour: 25000,
      chauffeurPricePerDay: 180000,
    });
  }
}
