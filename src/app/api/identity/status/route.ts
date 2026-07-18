import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { getLatestVerification } from "@/lib/identity/service";
import { identityAiEnabled } from "@/lib/identity/config";

export async function GET() {
  try {
    const user = await requireCurrentUser();
    const latest = await getLatestVerification(user.id);
    return NextResponse.json({
      identityStatus: user.identityStatus,
      licenseVerified: user.licenseVerified,
      creditScore: user.creditScore,
      creditScoreBand: user.creditScoreBand,
      addressVerified: user.addressVerified,
      address: {
        line: user.addressLine,
        city: user.addressCity,
        postalCode: user.addressPostalCode,
        country: user.addressCountry,
      },
      aiEnabled: identityAiEnabled(),
      latest: latest
        ? {
            id: latest.id,
            documentType: latest.documentType,
            status: latest.status,
            overallScore: latest.overallScore,
            livenessScore: latest.livenessScore,
            faceMatchScore: latest.faceMatchScore,
            ocrConfidence: latest.ocrConfidence,
            submittedAt: latest.submittedAt.toISOString(),
            verifiedAt: latest.verifiedAt?.toISOString() ?? null,
            rejectionReason: latest.rejectionReason,
            checkResults: latest.checkResults,
          }
        : null,
    });
  } catch {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
}
