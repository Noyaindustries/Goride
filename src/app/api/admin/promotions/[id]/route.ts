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

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = (await request.json()) as Record<string, unknown>;

    const data: Prisma.PromoCampaignUpdateInput = {};

    if (typeof body.code === "string") data.code = body.code.trim().toUpperCase();
    if (typeof body.kind === "string") {
      const kind = parseKind(body.kind);
      if (!kind) return NextResponse.json({ error: "Type invalide" }, { status: 400 });
      data.kind = kind;
    }
    if (typeof body.title === "string") data.title = body.title.trim();
    if (body.description !== undefined) {
      data.description =
        typeof body.description === "string" ? body.description.trim() || null : null;
    }
    if (typeof body.discountType === "string") {
      const discountType = parseDiscountType(body.discountType);
      if (!discountType) {
        return NextResponse.json({ error: "Mode de remise invalide" }, { status: 400 });
      }
      data.discountType = discountType;
    }
    if (typeof body.discountValue === "number") data.discountValue = body.discountValue;
    if (body.minBookingAmount !== undefined) {
      data.minBookingAmount =
        typeof body.minBookingAmount === "number" ? body.minBookingAmount : null;
    }
    if (body.maxDiscount !== undefined) {
      data.maxDiscount = typeof body.maxDiscount === "number" ? body.maxDiscount : null;
    }
    if (body.validFrom !== undefined) data.validFrom = parseDate(body.validFrom as string | null);
    if (body.validUntil !== undefined) {
      data.validUntil = parseDate(body.validUntil as string | null);
    }
    if (body.flashEndsAt !== undefined) {
      data.flashEndsAt = parseDate(body.flashEndsAt as string | null);
    }
    if (body.maxRedemptions !== undefined) {
      data.maxRedemptions =
        typeof body.maxRedemptions === "number" ? body.maxRedemptions : null;
    }
    if (typeof body.isActive === "boolean") data.isActive = body.isActive;
    if (body.organizationId !== undefined) {
      data.organization =
        typeof body.organizationId === "string" && body.organizationId
          ? { connect: { id: body.organizationId } }
          : { disconnect: true };
    }

    const campaign = await prisma.promoCampaign.update({ where: { id }, data });
    return NextResponse.json({ id: campaign.id, isActive: campaign.isActive });
  } catch {
    return NextResponse.json({ error: "Mise à jour impossible" }, { status: 400 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await params;
    await prisma.promoRedemption.deleteMany({ where: { campaignId: id } });
    await prisma.promoCampaign.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Suppression impossible" }, { status: 400 });
  }
}
