import { NextRequest, NextResponse } from "next/server";
import { prismaErrorResponse } from "@/lib/api-handler";
import { getCurrentUser } from "@/lib/auth";
import { buildQuoteInput, parseQuoteQuery } from "@/lib/pricing/parse-request";
import { computeFullBookingQuote } from "@/lib/pricing/full-quote";
import { isDynamicPricingEnabled } from "@/lib/pricing/config";
import { isPromotionsEnabled } from "@/lib/promotions/config";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const vehicleId = searchParams.get("vehicleId");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    if (!vehicleId || !startDate || !endDate) {
      return NextResponse.json(
        { error: "vehicleId, startDate et endDate sont requis." },
        { status: 400 },
      );
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (end <= start) {
      return NextResponse.json({ error: "Période invalide." }, { status: 400 });
    }

    const vehicle = await prisma.vehicle.findUnique({
      where: { id: vehicleId },
    });
    if (!vehicle) {
      return NextResponse.json({ error: "Véhicule introuvable." }, { status: 404 });
    }

    const options = parseQuoteQuery(searchParams);
    const user = await getCurrentUser();
    const breakdown = await computeFullBookingQuote(await buildQuoteInput(vehicle, start, end, options), {
      userId: user?.id,
      promoCode: options.promoCode,
      pointsToRedeem: options.pointsToRedeem,
    });

    return NextResponse.json({
      vehicleId,
      currency: vehicle.currency,
      dynamicPricingEnabled: isDynamicPricingEnabled(),
      promotionsEnabled: isPromotionsEnabled(),
      breakdown,
      promotions: breakdown.promotions,
      refreshedAt: new Date().toISOString(),
    });
  } catch (error) {
    return prismaErrorResponse(error, "api/pricing/quote");
  }
}
