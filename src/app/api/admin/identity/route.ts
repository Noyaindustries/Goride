import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    await requireAdmin();
    const rows = await prisma.identityVerification.findMany({
      orderBy: { submittedAt: "desc" },
      take: 100,
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });
    return NextResponse.json(
      rows.map((r) => ({
        id: r.id,
        userId: r.userId,
        userName: r.user.name,
        userEmail: r.user.email,
        documentType: r.documentType,
        status: r.status,
        overallScore: r.overallScore,
        livenessScore: r.livenessScore,
        faceMatchScore: r.faceMatchScore,
        creditScore: r.creditScore,
        creditScoreBand: r.creditScoreBand,
        addressVerified: r.addressVerified,
        documentValid: r.documentValid,
        licenseValid: r.licenseValid,
        ocrConfidence: r.ocrConfidence,
        addressLine: r.addressLine,
        addressCity: r.addressCity,
        addressCountry: r.addressCountry,
        rejectionReason: r.rejectionReason,
        submittedAt: r.submittedAt.toISOString(),
        verifiedAt: r.verifiedAt?.toISOString() ?? null,
        reviewedByAdmin: r.reviewedByAdmin,
      })),
    );
  } catch {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }
}
