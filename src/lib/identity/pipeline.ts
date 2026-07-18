import { IdentityStatus } from "@prisma/client";
import { THRESHOLDS, identityAutoApprove } from "@/lib/identity/config";
import { runAddressVerification } from "@/lib/identity/address";
import { runCreditCheck } from "@/lib/identity/credit";
import { runFaceMatch } from "@/lib/identity/face-match";
import { runLiveness } from "@/lib/identity/liveness";
import { runOcr, validateDocument } from "@/lib/identity/ocr";
import type { IdentityPipelineInput, IdentityPipelineResult } from "@/lib/identity/types";

export async function runIdentityPipeline(
  input: IdentityPipelineInput,
): Promise<IdentityPipelineResult> {
  const checks: IdentityPipelineResult["checks"] = [];

  const { data: ocr, confidence: ocrConfidence } = await runOcr(
    input.documentFrontBase64,
    input.documentType,
    input.userName,
  );
  checks.push({
    checkType: "ocr",
    passed: ocrConfidence >= THRESHOLDS.ocrConfidence,
    score: ocrConfidence,
    details: { extracted: ocr },
  });

  const { documentValid, licenseValid } = validateDocument(input.documentType, ocr);
  checks.push({
    checkType: "document_validity",
    passed: documentValid,
    details: { documentValid, licenseValid, documentType: input.documentType },
  });

  if (input.documentType === "permis") {
    checks.push({
      checkType: "license",
      passed: licenseValid,
      details: { categories: ocr.categories },
    });
  }

  const livenessScore = await runLiveness(input.selfieBase64);
  checks.push({
    checkType: "liveness",
    passed: livenessScore >= THRESHOLDS.liveness,
    score: livenessScore,
  });

  const faceMatchScore = await runFaceMatch(input.documentFrontBase64, input.selfieBase64);
  checks.push({
    checkType: "face_match",
    passed: faceMatchScore >= THRESHOLDS.faceMatch,
    score: faceMatchScore,
  });

  const { score: creditScore, band: creditScoreBand } = runCreditCheck(input.userId);
  checks.push({
    checkType: "credit",
    passed: creditScore >= 550,
    score: creditScore / 850,
    details: { creditScore, creditScoreBand },
  });

  const addressResult = runAddressVerification(input.address);
  checks.push({
    checkType: "address",
    passed: addressResult.verified,
    score: addressResult.score,
    details: addressResult.details,
  });

  const weighted =
    ocrConfidence * 0.2 +
    (documentValid ? 1 : 0) * 0.15 +
    livenessScore * 0.25 +
    faceMatchScore * 0.25 +
    addressResult.score * 0.15 +
    (creditScore / 850) * 0.1;

  const overallScore = Math.round(weighted * 100) / 100;
  const allPassed = checks.every((c) => c.passed);
  const autoApproved = identityAutoApprove() && allPassed && overallScore >= THRESHOLDS.overall;

  let rejectionReason: string | undefined;
  if (!allPassed) {
    const failed = checks.filter((c) => !c.passed).map((c) => c.checkType);
    rejectionReason = `Contrôles non satisfaits : ${failed.join(", ")}`;
  }

  return {
    ocr,
    ocrConfidence,
    licenseValid: input.documentType === "permis" ? licenseValid : true,
    documentValid,
    livenessScore,
    faceMatchScore,
    creditScore,
    creditScoreBand,
    addressVerified: addressResult.verified,
    overallScore,
    checks,
    autoApproved,
    rejectionReason: autoApproved ? undefined : rejectionReason,
  };
}

export function resolveStatusFromPipeline(result: IdentityPipelineResult): IdentityStatus {
  if (result.autoApproved) return IdentityStatus.verifie;
  const criticalFail = result.checks.some(
    (c) => !c.passed && ["liveness", "face_match", "document_validity"].includes(c.checkType),
  );
  if (criticalFail && result.overallScore < 0.5) return IdentityStatus.rejete;
  return IdentityStatus.en_cours;
}
