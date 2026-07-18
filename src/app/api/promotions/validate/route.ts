import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { validatePromoCode } from "@/lib/promotions/campaigns";
import { prisma } from "@/lib/prisma";

const MAX_CODE_LENGTH = 64;
const MAX_BOOKING_TOTAL = 500_000_000;

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const { code, bookingTotal } = (await request.json()) as {
      code?: string;
      bookingTotal?: number;
    };

    const trimmedCode = code?.trim();
    if (
      !trimmedCode ||
      trimmedCode.length > MAX_CODE_LENGTH ||
      bookingTotal == null ||
      bookingTotal <= 0 ||
      bookingTotal > MAX_BOOKING_TOTAL ||
      !Number.isFinite(bookingTotal)
    ) {
      return NextResponse.json({ error: "Code et montant requis." }, { status: 400 });
    }

    const orgMember = await prisma.organizationMember.findFirst({
      where: { userId: user.id },
    });

    const promo = await validatePromoCode({
      code: trimmedCode,
      userId: user.id,
      bookingTotal,
      organizationId: orgMember?.organizationId,
    });

    return NextResponse.json({ valid: true, promo });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Code invalide";
    const status = message === "Non authentifié" ? 401 : 400;
    return NextResponse.json({ valid: false, error: message }, { status });
  }
}
