import { createHash, randomInt } from "crypto";
import { AuthProvider } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { resolveRole } from "@/lib/auth";
import { ensureDefaultProfiles } from "@/lib/auth/profiles";
import { createUniqueReferralCode } from "@/lib/promotions/referral";
import { toE164 } from "@/lib/sms/phone-format";
import { buildOtpSmsBody, isTwilioConfigured, sendTwilioSms } from "@/lib/sms/twilio";

const OTP_TTL_MS = 10 * 60 * 1000;

function isDevOtpCodeResponseEnabled(): boolean {
  return process.env.NODE_ENV !== "production" && process.env.OTP_DEV_CODE_RESPONSE === "true";
}

function normalizePhone(phone: string): string {
  return toE164(phone);
}

function hashOtp(code: string): string {
  return createHash("sha256").update(code).digest("hex");
}

export function generateOtpCode(): string {
  return String(randomInt(100000, 999999));
}

export async function sendPhoneOtp(phone: string): Promise<{ devCode?: string }> {
  const normalized = normalizePhone(phone);
  const code = generateOtpCode();
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);

  await prisma.phoneOtp.deleteMany({ where: { phone: normalized } });
  await prisma.phoneOtp.create({
    data: {
      phone: normalized,
      codeHash: hashOtp(code),
      expiresAt,
    },
  });

  if (isTwilioConfigured()) {
    await sendTwilioSms(normalized, buildOtpSmsBody(code));
    return {};
  }

  if (isDevOtpCodeResponseEnabled()) {
    console.info(`[SMS dev] OTP ${normalized}: ${code}`);
    return { devCode: code };
  }

  throw new Error(
    "SMS non configuré. Ajoutez Twilio ou activez OTP_DEV_CODE_RESPONSE=true uniquement en local.",
  );
}

export async function verifyPhoneOtp(
  phone: string,
  code: string,
  name?: string,
): Promise<{ userId: string; isNew: boolean } | null> {
  const normalized = normalizePhone(phone);
  const record = await prisma.phoneOtp.findFirst({
    where: { phone: normalized },
    orderBy: { createdAt: "desc" },
  });

  if (!record || record.expiresAt < new Date() || record.codeHash !== hashOtp(code)) {
    return null;
  }

  await prisma.phoneOtp.deleteMany({ where: { phone: normalized } });

  let user = await prisma.user.findFirst({ where: { phone: normalized } });
  let isNew = false;

  if (!user) {
    const placeholderEmail = `phone.${normalized.replace(/\D/g, "")}@goride.local`;
    const displayName = name?.trim() || `Utilisateur ${normalized.slice(-4)}`;
    const passwordHash = await hashPassword(randomInt(1e15, 1e16).toString(36));
    user = await prisma.user.create({
      data: {
        email: placeholderEmail,
        name: displayName,
        phone: normalized,
        phoneVerified: true,
        passwordHash,
        role: resolveRole(placeholderEmail),
        referralCode: await createUniqueReferralCode(displayName),
      },
    });
    await prisma.authAccount.create({
      data: {
        userId: user.id,
        provider: AuthProvider.phone,
        providerAccountId: normalized,
      },
    });
    await ensureDefaultProfiles(user);
    isNew = true;
  } else {
    await prisma.user.update({
      where: { id: user.id },
      data: { phoneVerified: true },
    });
  }

  return { userId: user.id, isNew };
}
