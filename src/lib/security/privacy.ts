import { DataRequestStatus, DataRequestType } from "@prisma/client";
import { getLegalCompanyInfo } from "@/lib/legal/company";
import { LEGAL_CGU_VERSION, LEGAL_PRIVACY_VERSION } from "@/lib/legal/versions";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/security/audit";
import { decryptSensitive, isEncrypted } from "@/lib/security/encryption";

export async function getOrCreateConsent(userId: string) {
  return prisma.userConsent.upsert({
    where: { userId },
    create: { userId },
    update: {},
  });
}

export async function updateConsent(
  userId: string,
  data: {
    marketing?: boolean;
    analytics?: boolean;
    ccpaDoNotSell?: boolean;
    gdprLawfulBasis?: string;
    termsVersion?: string;
    privacyVersion?: string;
  },
) {
  const record = await prisma.userConsent.upsert({
    where: { userId },
    create: { userId, ...data },
    update: { ...data, updatedAt: new Date() },
  });
  await writeAuditLog({
    userId,
    action: "consent_updated",
    resource: "user_consent",
    resourceId: record.id,
    metadata: data,
  });
  return record;
}

export async function exportUserData(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      bookings: { include: { vehicle: true, payments: true } },
      consent: true,
      identityVerifications: { select: { id: true, documentType: true, status: true, submittedAt: true } },
      sessions: { select: { id: true, deviceLabel: true, lastActiveAt: true, createdAt: true } },
    },
  });
  if (!user) return null;

  const safeUser = {
    ...user,
    passwordHash: "[REDACTED]",
    twoFactorSecret: user.twoFactorSecret
      ? isEncrypted(user.twoFactorSecret)
        ? "[ENCRYPTED]"
        : "[SET]"
      : null,
  };

  await prisma.dataSubjectRequest.create({
    data: { userId, type: DataRequestType.export, status: DataRequestStatus.completed, completedAt: new Date() },
  });

  await writeAuditLog({ userId, action: "data_export", resource: "user", resourceId: userId });

  return {
    exportedAt: new Date().toISOString(),
    regulation: "RGPD Art. 20 / CCPA Right to Know",
    user: safeUser,
  };
}

export async function requestAccountDeletion(userId: string) {
  const req = await prisma.dataSubjectRequest.create({
    data: { userId, type: DataRequestType.delete, status: DataRequestStatus.pending },
  });
  await writeAuditLog({
    userId,
    action: "data_deletion_requested",
    resource: "data_subject_request",
    resourceId: req.id,
  });
  return req;
}

export async function getPrivacyPolicyMeta() {
  const company = await getLegalCompanyInfo();
  return {
    termsVersion: LEGAL_CGU_VERSION,
    privacyVersion: LEGAL_PRIVACY_VERSION,
    gdpr: {
      controller: company.legalName,
      dpoEmail: company.dpoEmail,
      lawfulBases: ["contract", "consent", "legitimate_interest"],
      retentionDays: 365 * 3,
    },
    ccpa: {
      categoriesCollected: ["identifiers", "commercial", "geolocation", "biometric_kyc"],
      doNotSellSupported: true,
    },
  };
}

/** Déchiffre les champs sensibles OAuth avant usage interne */
export function decryptOAuthToken(stored: string | null | undefined): string | null {
  if (!stored) return null;
  try {
    return isEncrypted(stored) ? decryptSensitive(stored) : stored;
  } catch {
    return null;
  }
}
