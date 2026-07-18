import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { adminReviewVerification } from "@/lib/identity/service";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const row = await prisma.identityVerification.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, identityStatus: true } },
      },
    });
    if (!row) {
      return NextResponse.json({ error: "Dossier introuvable." }, { status: 404 });
    }
    const checks = await prisma.identityCheckLog.findMany({
      where: { verificationId: id },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json({
      id: row.id,
      userId: row.userId,
      userName: row.user.name,
      userEmail: row.user.email,
      userPhone: row.user.phone,
      userIdentityStatus: row.user.identityStatus,
      documentType: row.documentType,
      status: row.status,
      overallScore: row.overallScore,
      livenessScore: row.livenessScore,
      faceMatchScore: row.faceMatchScore,
      creditScore: row.creditScore,
      creditScoreBand: row.creditScoreBand,
      addressVerified: row.addressVerified,
      documentValid: row.documentValid,
      licenseValid: row.licenseValid,
      ocrConfidence: row.ocrConfidence,
      addressLine: row.addressLine,
      addressCity: row.addressCity,
      addressPostalCode: row.addressPostalCode,
      addressCountry: row.addressCountry,
      rejectionReason: row.rejectionReason,
      submittedAt: row.submittedAt.toISOString(),
      verifiedAt: row.verifiedAt?.toISOString() ?? null,
      reviewedByAdmin: row.reviewedByAdmin,
      hasDocumentFront: Boolean(row.documentFrontPath),
      hasDocumentBack: Boolean(row.documentBackPath),
      hasSelfie: Boolean(row.selfiePath),
      files: {
        front: row.documentFrontPath
          ? `/api/admin/identity/${row.id}/file?kind=front`
          : null,
        back: row.documentBackPath
          ? `/api/admin/identity/${row.id}/file?kind=back`
          : null,
        selfie: row.selfiePath
          ? `/api/admin/identity/${row.id}/file?kind=selfie`
          : null,
      },
      checks: checks.map((c) => ({
        checkType: c.checkType,
        passed: c.passed,
        score: c.score,
      })),
    });
  } catch {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = (await request.json()) as { decision?: string; rejectionReason?: string };
    if (body.decision !== "approve" && body.decision !== "reject") {
      return NextResponse.json({ error: "decision: approve | reject" }, { status: 400 });
    }
    const updated = await adminReviewVerification(id, body.decision, body.rejectionReason);
    if (!updated) {
      return NextResponse.json({ error: "Dossier introuvable." }, { status: 404 });
    }
    return NextResponse.json({ id: updated.id, status: updated.status });
  } catch {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }
}
