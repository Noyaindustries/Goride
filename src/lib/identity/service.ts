import { IdentityStatus, type DocumentType, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { resolveStatusFromPipeline, runIdentityPipeline } from "@/lib/identity/pipeline";
import { saveIdentityImage } from "@/lib/identity/storage";
import type { IdentityPipelineInput } from "@/lib/identity/types";
import { writeAuditLog } from "@/lib/security/audit";

export async function submitIdentityVerification(
  userId: string,
  userName: string,
  payload: Omit<IdentityPipelineInput, "userId" | "userName">,
) {
  const verification = await prisma.identityVerification.create({
    data: {
      userId,
      documentType: payload.documentType,
      status: IdentityStatus.en_cours,
    },
  });

  const frontPath = await saveIdentityImage(
    userId,
    verification.id,
    "front",
    payload.documentFrontBase64,
  );
  const backPath = payload.documentBackBase64
    ? await saveIdentityImage(userId, verification.id, "back", payload.documentBackBase64)
    : null;
  const selfiePath = await saveIdentityImage(userId, verification.id, "selfie", payload.selfieBase64);

  const result = await runIdentityPipeline({
    userId,
    userName,
    ...payload,
  });

  const status = resolveStatusFromPipeline(result);

  const updated = await prisma.$transaction(async (tx) => {
    const record = await tx.identityVerification.update({
      where: { id: verification.id },
      data: {
        documentFrontPath: frontPath,
        documentBackPath: backPath,
        selfiePath,
        ocrExtracted: result.ocr as Prisma.InputJsonValue,
        ocrConfidence: result.ocrConfidence,
        licenseValid: result.licenseValid,
        documentValid: result.documentValid,
        livenessScore: result.livenessScore,
        faceMatchScore: result.faceMatchScore,
        creditScore: result.creditScore,
        creditScoreBand: result.creditScoreBand,
        addressLine: payload.address.line,
        addressCity: payload.address.city,
        addressPostalCode: payload.address.postalCode,
        addressCountry: payload.address.country,
        addressVerified: result.addressVerified,
        overallScore: result.overallScore,
        checkResults: result.checks as Prisma.InputJsonValue,
        status,
        verifiedAt: status === IdentityStatus.verifie ? new Date() : null,
        rejectionReason: status === IdentityStatus.rejete ? result.rejectionReason : null,
      },
    });

    await tx.identityCheckLog.createMany({
      data: result.checks.map((c) => ({
        verificationId: verification.id,
        checkType: c.checkType,
        passed: c.passed,
        score: c.score ?? null,
        details: (c.details ?? {}) as Prisma.InputJsonValue,
      })),
    });

    await tx.user.update({
      where: { id: userId },
      data: {
        identityStatus: status,
        licenseVerified: result.licenseValid,
        creditScore: result.creditScore,
        creditScoreBand: result.creditScoreBand,
        addressLine: payload.address.line,
        addressCity: payload.address.city,
        addressPostalCode: payload.address.postalCode,
        addressCountry: payload.address.country,
        addressVerified: result.addressVerified,
      },
    });

    return record;
  });

  await writeAuditLog({
    userId,
    action: "identity_submitted",
    resource: "identity_verification",
    resourceId: updated.id,
    metadata: { status, overallScore: result.overallScore },
  });

  return { verification: updated, result, status };
}

export async function getLatestVerification(userId: string) {
  return prisma.identityVerification.findFirst({
    where: { userId },
    orderBy: { submittedAt: "desc" },
  });
}

export async function adminReviewVerification(
  verificationId: string,
  decision: "approve" | "reject",
  rejectionReason?: string,
) {
  const verification = await prisma.identityVerification.findUnique({
    where: { id: verificationId },
  });
  if (!verification) return null;

  const status =
    decision === "approve" ? IdentityStatus.verifie : IdentityStatus.rejete;

  await prisma.$transaction([
    prisma.identityVerification.update({
      where: { id: verificationId },
      data: {
        status,
        verifiedAt: decision === "approve" ? new Date() : null,
        rejectionReason: decision === "reject" ? rejectionReason ?? "Refus administrateur" : null,
        reviewedByAdmin: true,
      },
    }),
    prisma.user.update({
      where: { id: verification.userId },
      data: {
        identityStatus: status,
        licenseVerified: decision === "approve" && verification.documentType === "permis",
      },
    }),
  ]);

  return prisma.identityVerification.findUnique({ where: { id: verificationId } });
}
