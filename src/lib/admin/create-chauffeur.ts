import { UserRole } from "@prisma/client";
import { linkEmailAccount } from "@/lib/auth/accounts";
import { ensureDefaultProfiles } from "@/lib/auth/profiles";
import { userExistsSelect } from "@/lib/auth/user-select";
import type { AdminHrChauffeurRow } from "@/lib/admin/hr-data";
import { isChauffeurAssetUrl } from "@/lib/admin/chauffeur-asset-storage";
import { ensureChauffeurProfile } from "@/lib/chauffeur/profile";
import { hashPassword } from "@/lib/password";
import { createUniqueReferralCode } from "@/lib/promotions/referral";
import { prisma } from "@/lib/prisma";

export type CreateChauffeurInput = {
  name: string;
  email: string;
  password?: string;
  phone?: string;
  licenseNumber?: string;
  licenseExpiry?: Date | null;
  yearsExperience?: number;
  languages?: string[];
  serviceZones?: string[];
  bio?: string;
  photoUrl?: string | null;
  attachmentUrls?: string[];
};

const MAX_ATTACHMENTS = 6;

function sanitizeAssetUrls(urls: string[] | undefined, max: number): string[] {
  if (!urls?.length) return [];
  return urls.filter(isChauffeurAssetUrl).slice(0, max);
}

export type CreateChauffeurResult = {
  chauffeur: AdminHrChauffeurRow;
  promoted: boolean;
};

export function parseChauffeurList(
  value: string | undefined,
  fallback: string[] = [],
): string[] {
  if (!value?.trim()) return fallback;
  return value
    .split(/[,;]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function adminCreateChauffeur(
  input: CreateChauffeurInput,
): Promise<CreateChauffeurResult> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const password = input.password ?? "";

  if (!name || !email) {
    throw new Error("Nom et email requis.");
  }

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true, role: true },
  });

  let userId: string;
  let promoted = false;

  if (existing) {
    if (existing.role === UserRole.chauffeur) {
      throw new Error("Un chauffeur existe déjà avec cet email.");
    }
    if (existing.role === UserRole.admin) {
      throw new Error("Impossible de convertir un compte administrateur en chauffeur.");
    }
    promoted = true;
    userId = existing.id;
    const data: { role: UserRole; passwordHash?: string; name?: string; phone?: string } = {
      role: UserRole.chauffeur,
      name,
    };
    if (input.phone) {
      const phoneTaken = await prisma.user.findFirst({
        where: { phone: input.phone, NOT: { id: userId } },
        select: userExistsSelect,
      });
      if (phoneTaken) {
        throw new Error("Ce numéro est déjà associé à un autre compte.");
      }
      data.phone = input.phone;
    }
    if (password.length >= 8) {
      data.passwordHash = await hashPassword(password);
    }
    await prisma.user.update({ where: { id: userId }, data });
  } else {
    if (password.length < 8) {
      throw new Error("Mot de passe requis (8 caractères minimum) pour un nouveau compte.");
    }
    if (input.phone) {
      const phoneTaken = await prisma.user.findFirst({
        where: { phone: input.phone },
        select: userExistsSelect,
      });
      if (phoneTaken) {
        throw new Error("Ce numéro est déjà associé à un compte.");
      }
    }
    const user = await prisma.user.create({
      data: {
        email,
        name,
        phone: input.phone,
        passwordHash: await hashPassword(password),
        role: UserRole.chauffeur,
        emailVerified: true,
        referralCode: await createUniqueReferralCode(name),
      },
    });
    userId = user.id;
    await linkEmailAccount(userId, email);
    await ensureDefaultProfiles(user);
  }

  await ensureChauffeurProfile(userId);

  const profileUpdate: {
    licenseNumber?: string;
    licenseExpiry?: Date | null;
    yearsExperience?: number;
    languages?: string[];
    serviceZones?: string[];
    bio?: string;
    photoUrl?: string | null;
    attachmentUrls?: string[];
  } = {};

  if (input.photoUrl && isChauffeurAssetUrl(input.photoUrl)) {
    profileUpdate.photoUrl = input.photoUrl;
  }
  const attachments = sanitizeAssetUrls(input.attachmentUrls, MAX_ATTACHMENTS);
  if (attachments.length > 0) {
    profileUpdate.attachmentUrls = attachments;
  }

  if (input.licenseNumber?.trim()) {
    profileUpdate.licenseNumber = input.licenseNumber.trim();
  }
  if (input.licenseExpiry !== undefined) {
    profileUpdate.licenseExpiry = input.licenseExpiry;
  }
  if (input.yearsExperience !== undefined && input.yearsExperience >= 0) {
    profileUpdate.yearsExperience = input.yearsExperience;
  }
  if (input.languages?.length) profileUpdate.languages = input.languages;
  if (input.serviceZones?.length) profileUpdate.serviceZones = input.serviceZones;
  if (input.bio?.trim()) profileUpdate.bio = input.bio.trim();

  const profile = await prisma.chauffeurProfile.update({
    where: { userId },
    data: profileUpdate,
  });

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { id: true, name: true, email: true },
  });

  const activeMissions = await prisma.chauffeurMission.count({
    where: {
      chauffeurId: userId,
      status: { in: ["assigned", "en_route", "en_service"] },
    },
  });

  return {
    promoted,
    chauffeur: {
      id: user.id,
      name: user.name,
      email: user.email,
      onlineStatus: profile.onlineStatus,
      rating: profile.rating,
      totalMissions: profile.totalMissions,
      languages: profile.languages,
      serviceZones: profile.serviceZones,
      activeMissions,
      photoUrl: profile.photoUrl,
      attachmentCount: profile.attachmentUrls.length,
    },
  };
}
