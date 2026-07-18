import { ProfileType, type User, type UserProfile } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PROFILE_LABELS } from "@/lib/auth/constants";

type EnsureProfilesUser = Pick<User, "id"> &
  Partial<Pick<User, "activeProfileId" | "profileType">>;

export async function ensureDefaultProfiles(user: EnsureProfilesUser): Promise<UserProfile[]> {
  const existing = await prisma.userProfile.findMany({ where: { userId: user.id } });
  if (existing.length > 0) {
    if (!user.activeProfileId) {
      const active = existing.find((p) => p.isDefault) ?? existing[0];
      await activateProfile(user.id, active.id);
    }
    return existing;
  }

  const personnel = await prisma.userProfile.create({
    data: {
      userId: user.id,
      type: ProfileType.personnel,
      label: PROFILE_LABELS.personnel,
      isDefault: user.profileType === ProfileType.personnel,
    },
  });

  const professionnel = await prisma.userProfile.create({
    data: {
      userId: user.id,
      type: ProfileType.professionnel,
      label: PROFILE_LABELS.professionnel,
      isDefault: user.profileType === ProfileType.professionnel,
    },
  });

  const active = user.profileType === ProfileType.professionnel ? professionnel : personnel;
  await activateProfile(user.id, active.id);
  return [personnel, professionnel];
}

export async function activateProfile(userId: string, profileId: string): Promise<UserProfile | null> {
  const profile = await prisma.userProfile.findFirst({
    where: { id: profileId, userId },
  });
  if (!profile) return null;

  /* Séquentiel : les transactions Prisma/MongoDB exigent un replica set (souvent absent en M0). */
  await prisma.userProfile.updateMany({
    where: { userId },
    data: { isDefault: false },
  });
  await prisma.userProfile.update({
    where: { id: profileId },
    data: { isDefault: true },
  });
  await prisma.user.update({
    where: { id: userId },
    data: {
      activeProfileId: profileId,
      profileType: profile.type,
    },
  });

  return profile;
}

export async function listProfiles(userId: string): Promise<UserProfile[]> {
  return prisma.userProfile.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
  });
}
