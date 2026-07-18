import { DocumentType } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { submitIdentityVerification } from "@/lib/identity/service";
import { validateIdentityBase64Image } from "@/lib/security/identity-image-limits";

function isDocumentType(v: string): v is DocumentType {
  return v === "permis" || v === "carte_identite" || v === "passeport";
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const body = (await request.json()) as {
      documentType?: string;
      documentFrontBase64?: string;
      documentBackBase64?: string;
      selfieBase64?: string;
      address?: {
        line?: string;
        city?: string;
        postalCode?: string;
        country?: string;
      };
    };

    if (!body.documentType || !isDocumentType(body.documentType)) {
      return NextResponse.json({ error: "Type de document invalide." }, { status: 400 });
    }
    if (!body.documentFrontBase64 || !body.selfieBase64) {
      return NextResponse.json(
        { error: "Photo du document (recto) et selfie requis." },
        { status: 400 },
      );
    }

    for (const [value, label] of [
      [body.documentFrontBase64, "Document (recto)"],
      [body.selfieBase64, "Selfie"],
      ...(body.documentBackBase64 ? [[body.documentBackBase64, "Document (verso)"]] : []),
    ] as [string, string][]) {
      const check = validateIdentityBase64Image(value, label);
      if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }
    }
    const address = body.address;
    if (!address?.line?.trim() || !address?.city?.trim() || !address?.country?.trim()) {
      return NextResponse.json({ error: "Adresse complète requise." }, { status: 400 });
    }

    const { verification, result, status } = await submitIdentityVerification(user.id, user.name, {
      documentType: body.documentType,
      documentFrontBase64: body.documentFrontBase64,
      documentBackBase64: body.documentBackBase64,
      selfieBase64: body.selfieBase64,
      address: {
        line: address.line!.trim(),
        city: address.city!.trim(),
        postalCode: address.postalCode?.trim() ?? "",
        country: address.country!.trim(),
      },
    });

    return NextResponse.json({
      id: verification.id,
      status,
      overallScore: result.overallScore,
      checks: result.checks,
      ocr: result.ocr,
      autoApproved: result.autoApproved,
      rejectionReason: result.rejectionReason,
    });
  } catch (error) {
    console.error("[identity/submit]", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Vérification impossible." },
      { status: 500 },
    );
  }
}
