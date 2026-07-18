import { NextRequest, NextResponse } from "next/server";
import { resolveRole } from "@/lib/auth";
import { linkEmailAccount } from "@/lib/auth/accounts";
import { jsonWithSession } from "@/lib/auth/login";
import { ensureDefaultProfiles } from "@/lib/auth/profiles";
import { sessionMetaFromRequest } from "@/lib/auth/request-meta";
import { writeAuditLog } from "@/lib/security/audit";
import { assessFraudRisk } from "@/lib/security/fraud";
import { getOrCreateConsent } from "@/lib/security/privacy";
import { securityContextFromRequest } from "@/lib/security/request-context";
import { hashPassword } from "@/lib/password";
import {
  createUniqueReferralCode,
  ensureUserReferralCode,
  linkReferralOnSignup,
} from "@/lib/promotions/referral";
import { userExistsSelect } from "@/lib/auth/user-select";
import { prisma } from "@/lib/prisma";
import {
  CURRENT_SIGNUP_TERMS_VERSION,
  LEGAL_PRIVACY_VERSION,
} from "@/lib/legal/versions";
import { authRouteErrorResponse } from "@/lib/auth/route-errors";
import { updateConsent } from "@/lib/security/privacy";
import { normalizeSignupPhone } from "@/lib/sms/phone-format";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      password?: string;
      phone?: string;
      profileType?: "personnel" | "professionnel";
      referralCode?: string;
      acceptedSignupTermsVersion?: string;
    };
    const name = body.name?.trim() ?? "";
    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";
    if (!name || !email || !body.phone?.trim() || password.length < 8) {
      return NextResponse.json(
        { error: "Nom, email, téléphone et mot de passe (8 caractères min.) requis." },
        { status: 400 },
      );
    }

    let phone: string;
    try {
      phone = normalizeSignupPhone(body.phone);
    } catch (phoneError) {
      const message =
        phoneError instanceof Error ? phoneError.message : "Numéro de téléphone invalide.";
      return NextResponse.json({ error: message }, { status: 400 });
    }

    if (body.acceptedSignupTermsVersion !== CURRENT_SIGNUP_TERMS_VERSION) {
      return NextResponse.json(
        {
          error:
            "Vous devez accepter les CGU et la politique de confidentialité pour créer un compte.",
        },
        { status: 400 },
      );
    }

    const existing = await prisma.user.findUnique({
      where: { email },
      select: userExistsSelect,
    });
    if (existing) {
      return NextResponse.json({ error: "Un compte existe déjà avec cet email." }, { status: 409 });
    }

    const existingPhone = await prisma.user.findFirst({
      where: { phone },
      select: userExistsSelect,
    });
    if (existingPhone) {
      return NextResponse.json(
        { error: "Un compte existe déjà avec ce numéro de téléphone." },
        { status: 409 },
      );
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        email,
        name,
        phone,
        passwordHash,
        profileType: body.profileType === "professionnel" ? "professionnel" : "personnel",
        role: resolveRole(email),
        referralCode: await createUniqueReferralCode(name),
      },
    });

    await linkEmailAccount(user.id, email);

    await ensureDefaultProfiles(user);
    await getOrCreateConsent(user.id);
    await updateConsent(user.id, {
      termsVersion: CURRENT_SIGNUP_TERMS_VERSION,
      privacyVersion: LEGAL_PRIVACY_VERSION,
    });
    try {
      await ensureUserReferralCode(user.id, user.name);
    } catch (referralCodeError) {
      console.error("[auth/register] referral code", referralCodeError);
    }
    if (body.referralCode?.trim()) {
      try {
        await linkReferralOnSignup(user.id, body.referralCode.trim());
      } catch (referralLinkError) {
        console.error("[auth/register] referral link", referralLinkError);
      }
    }

    const sec = securityContextFromRequest(request);
    let fraudBlocked = false;
    try {
      const fraud = await assessFraudRisk({
        userId: user.id,
        email,
        ipAddress: sec.ipAddress,
        userAgent: sec.userAgent,
        action: "register",
      });
      fraudBlocked = fraud.blocked;
    } catch (fraudError) {
      console.error("[auth/register] fraud assessment", fraudError);
    }
    if (fraudBlocked) {
      return NextResponse.json({ error: "Inscription refusée (contrôle anti-fraude)." }, { status: 403 });
    }

    await writeAuditLog({
      userId: user.id,
      actorEmail: email,
      action: "register",
      ipAddress: sec.ipAddress,
      userAgent: sec.userAgent,
    });
    return jsonWithSession(user, sessionMetaFromRequest(request), { status: 201 }, request);
  } catch (error) {
    return authRouteErrorResponse(error, "auth/register", "Inscription impossible.");
  }
}
