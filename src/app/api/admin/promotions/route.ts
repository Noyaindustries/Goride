import { NextRequest, NextResponse } from "next/server";
import {
  PromoCampaignKind,
  PromoDiscountType,
  type Prisma,
} from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function parseKind(value: string): PromoCampaignKind | null {
  return Object.values(PromoCampaignKind).includes(value as PromoCampaignKind)
    ? (value as PromoCampaignKind)
    : null;
}

function parseDiscountType(value: string): PromoDiscountType | null {
  return Object.values(PromoDiscountType).includes(value as PromoDiscountType)
    ? (value as PromoDiscountType)
    : null;
}

function parseDate(value: string | undefined | null): Date | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function GET() {
  try {
    await requireAdmin();
    const campaigns = await prisma.promoCampaign.findMany({
      orderBy: { createdAt: "desc" },
      include: { organization: { select: { id: true, name: true } } },
    });

    return NextResponse.json(
      campaigns.map((c) => ({
        id: c.id,
        code: c.code,
        kind: c.kind,
        title: c.title,
        description: c.description,
        discountType: c.discountType,
        discountValue: c.discountValue,
        minBookingAmount: c.minBookingAmount,
        maxDiscount: c.maxDiscount,
        validFrom: c.validFrom?.toISOString() ?? null,
        validUntil: c.validUntil?.toISOString() ?? null,
        flashEndsAt: c.flashEndsAt?.toISOString() ?? null,
        maxRedemptions: c.maxRedemptions,
        redemptionCount: c.redemptionCount,
        isActive: c.isActive,
        organizationId: c.organizationId,
        organizationName: c.organization?.name ?? null,
        createdAt: c.createdAt.toISOString(),
      })),
    );
  } catch {
    return NextResponse.json(null, { status: 403 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const body = (await request.json()) as {
      code?: string;
      kind?: string;
      title?: string;
      description?: string;
      discountType?: string;
      discountValue?: number;
      minBookingAmount?: number | null;
      maxDiscount?: number | null;
      validFrom?: string | null;
      validUntil?: string | null;
      flashEndsAt?: string | null;
      maxRedemptions?: number | null;
      isActive?: boolean;
      organizationId?: string | null;
    };

    const code = body.code?.trim().toUpperCase();
    const kind = body.kind ? parseKind(body.kind) : null;
    const discountType = body.discountType ? parseDiscountType(body.discountType) : null;
    const title = body.title?.trim();

    if (!code || !kind || !discountType || !title || body.discountValue == null) {
      return NextResponse.json(
        { error: "Code, type, titre, mode de remise et valeur sont requis." },
        { status: 400 },
      );
    }

    if (body.discountValue <= 0) {
      return NextResponse.json({ error: "La valeur de remise doit être positive." }, { status: 400 });
    }

    const data: Prisma.PromoCampaignCreateInput = {
      code,
      kind,
      title,
      description: body.description?.trim() || null,
      discountType,
      discountValue: body.discountValue,
      minBookingAmount: body.minBookingAmount ?? null,
      maxDiscount: body.maxDiscount ?? null,
      validFrom: parseDate(body.validFrom) ?? null,
      validUntil: parseDate(body.validUntil) ?? null,
      flashEndsAt: parseDate(body.flashEndsAt) ?? null,
      maxRedemptions: body.maxRedemptions ?? null,
      isActive: body.isActive ?? true,
      organization: body.organizationId
        ? { connect: { id: body.organizationId } }
        : undefined,
    };

    const campaign = await prisma.promoCampaign.create({ data });

    return NextResponse.json({ id: campaign.id, code: campaign.code }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error && error.message.includes("Unique constraint")
        ? "Ce code promo existe déjà."
        : "Création impossible.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
