import { UserRole, type ProfileType } from "@prisma/client";
import { linkEmailAccount } from "@/lib/auth/accounts";
import { ensureDefaultProfiles } from "@/lib/auth/profiles";
import { userExistsSelect } from "@/lib/auth/user-select";
import { ensureChauffeurProfile } from "@/lib/chauffeur/profile";
import { hashPassword } from "@/lib/password";
import { createUniqueReferralCode } from "@/lib/promotions/referral";
import { prisma } from "@/lib/prisma";
import { normalizeSignupPhone } from "@/lib/sms/phone-format";

export type AdminCreateUserInput = {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role: "admin" | "user" | "chauffeur";
  profileType?: ProfileType;
};

export type AdminCreateUserResult = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  profileType: ProfileType;
  identityStatus: string;
  phoneVerified: boolean;
  emailVerified: boolean;
  accountStatus: string;
  bookingsCount: number;
  createdAt: string;
};

export async function adminCreateUser(input: AdminCreateUserInput): Promise<AdminCreateUserResult> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const password = input.password;

  if (!name || !email) {
    throw new Error("Nom et email requis.");
  }
  if (password.length < 8) {
    throw new Error("Mot de passe requis (8 caractères minimum).");
  }

  let phone: string | undefined;
  if (input.phone?.trim()) {
    try {
      phone = normalizeSignupPhone(input.phone);
    } catch (phoneError) {
      const message =
        phoneError instanceof Error ? phoneError.message : "Numéro de téléphone invalide.";
      throw new Error(message);
    }
    const phoneTaken = await prisma.user.findFirst({
      where: { phone },
      select: userExistsSelect,
    });
    if (phoneTaken) {
      throw new Error("Un compte existe déjà avec ce numéro de téléphone.");
    }
  }

  const existing = await prisma.user.findUnique({
    where: { email },
    select: userExistsSelect,
  });
  if (existing) {
    throw new Error("Un compte existe déjà avec cet email.");
  }

  const profileType = input.profileType === "professionnel" ? "professionnel" : "personnel";

  const user = await prisma.user.create({
    data: {
      email,
      name,
      phone,
      passwordHash: await hashPassword(password),
      profileType,
      role: input.role as UserRole,
      emailVerified: true,
      referralCode: await createUniqueReferralCode(name),
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      profileType: true,
      identityStatus: true,
      phoneVerified: true,
      emailVerified: true,
      accountStatus: true,
      createdAt: true,
      _count: { select: { bookings: true } },
    },
  });

  await linkEmailAccount(user.id, email);
  await ensureDefaultProfiles(user);

  if (input.role === UserRole.chauffeur) {
    await ensureChauffeurProfile(user.id);
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    profileType: user.profileType,
    identityStatus: user.identityStatus,
    phoneVerified: user.phoneVerified,
    emailVerified: user.emailVerified,
    accountStatus: user.accountStatus,
    bookingsCount: user._count.bookings,
    createdAt: user.createdAt.toISOString(),
  };
}
