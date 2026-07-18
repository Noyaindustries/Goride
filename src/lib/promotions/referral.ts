import { randomBytes } from "crypto";
import { LoyaltyLedgerReason } from "@prisma/client";
import { REFERRAL_CONFIG } from "@/lib/promotions/config";
import { creditLoyaltyPoints } from "@/lib/promotions/loyalty";
import { prisma } from "@/lib/prisma";

export function buildReferralCodeForUser(userId: string, name: string): string {
  const slug = name
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 4)
    .toUpperCase();
  const suffix = userId.slice(-5).toUpperCase();
  return `${REFERRAL_CONFIG.codePrefix}${slug || "RIDE"}${suffix}`;
}

function buildReferralCodeCandidate(name: string): string {
  const slug = name
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 4)
    .toUpperCase();
  const suffix = randomBytes(3).toString("hex").toUpperCase();
  return `${REFERRAL_CONFIG.codePrefix}${slug || "RIDE"}${suffix}`;
}

export async function createUniqueReferralCode(name: string): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const code = buildReferralCodeCandidate(name);
    const exists = await prisma.user.findUnique({ where: { referralCode: code } });
    if (!exists) return code;
  }

  return `${REFERRAL_CONFIG.codePrefix}${randomBytes(6).toString("hex").toUpperCase()}`;
}

export async function ensureUserReferralCode(userId: string, name: string): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { referralCode: true },
  });
  if (user?.referralCode) return user.referralCode;

  let code = buildReferralCodeForUser(userId, name);
  let attempt = 0;
  while (attempt < 5) {
    const exists = await prisma.user.findUnique({ where: { referralCode: code } });
    if (!exists) break;
    code = await createUniqueReferralCode(name);
    attempt++;
  }

  await prisma.user.update({
    where: { id: userId },
    data: { referralCode: code },
  });
  return code;
}

export async function linkReferralOnSignup(referredUserId: string, referralCode: string) {
  const referrer = await prisma.user.findFirst({
    where: { referralCode: referralCode.trim().toUpperCase() },
  });
  if (!referrer || referrer.id === referredUserId) return;

  const existing = await prisma.referral.findUnique({
    where: { referredUserId },
  });
  if (existing) return;

  await prisma.user.update({
    where: { id: referredUserId },
    data: { referredByUserId: referrer.id },
  });
  await prisma.referral.create({
    data: {
      referrerId: referrer.id,
      referredUserId,
      referrerBonusPoints: REFERRAL_CONFIG.referrerBonusPoints,
      referredBonusPoints: REFERRAL_CONFIG.referredWelcomePoints,
    },
  });

  await creditLoyaltyPoints({
    userId: referredUserId,
    points: REFERRAL_CONFIG.referredWelcomePoints,
    reason: LoyaltyLedgerReason.referral_welcome,
    note: `Bienvenue — parrainage ${referrer.name}`,
  });
}

export async function completeReferralOnFirstPaidBooking(userId: string, bookingId: string) {
  const referral = await prisma.referral.findUnique({
    where: { referredUserId: userId },
  });
  if (!referral || referral.completedAt) return;

  const paidCount = await prisma.booking.count({
    where: {
      userId,
      status: { in: ["confirmee", "en_cours", "terminee"] },
    },
  });
  if (paidCount > 1) return;

  await prisma.referral.update({
    where: { id: referral.id },
    data: { completedAt: new Date() },
  });

  await creditLoyaltyPoints({
    userId: referral.referrerId,
    points: referral.referrerBonusPoints,
    reason: LoyaltyLedgerReason.referral_bonus,
    bookingId,
    note: "Parrainage — première location du filleul",
  });
}
