import { NextResponse } from "next/server";
import { findActiveFlashOffers } from "@/lib/promotions/campaigns";

export async function GET() {
  const offers = await findActiveFlashOffers();
  return NextResponse.json({
    offers: offers.map((o) => ({
      id: o.id,
      code: o.code,
      title: o.title,
      description: o.description,
      discountType: o.discountType,
      discountValue: o.discountValue,
      flashEndsAt: o.flashEndsAt?.toISOString() ?? null,
    })),
  });
}
