import type { ChauffeurOnlineStatus, ChauffeurProfile, User } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function ensureChauffeurProfile(userId: string): Promise<ChauffeurProfile> {
  const existing = await prisma.chauffeurProfile.findUnique({ where: { userId } });
  if (existing) return existing;
  return prisma.chauffeurProfile.create({
    data: { userId, serviceZones: ["Dakar"] },
  });
}

export async function updateChauffeurOnlineStatus(
  userId: string,
  onlineStatus: ChauffeurOnlineStatus,
): Promise<ChauffeurProfile> {
  await ensureChauffeurProfile(userId);
  return prisma.chauffeurProfile.update({
    where: { userId },
    data: { onlineStatus },
  });
}

export async function updateChauffeurProfile(
  userId: string,
  data: {
    bio?: string;
    licenseNumber?: string;
    yearsExperience?: number;
    languages?: string[];
    serviceZones?: string[];
  },
): Promise<ChauffeurProfile> {
  await ensureChauffeurProfile(userId);
  return prisma.chauffeurProfile.update({
    where: { userId },
    data,
  });
}

export type ChauffeurProfilePayload = {
  user: Pick<User, "id" | "name" | "email" | "phone" | "identityStatus" | "licenseVerified">;
  profile: ChauffeurProfile;
};

export async function getChauffeurProfilePayload(
  userId: string,
): Promise<ChauffeurProfilePayload> {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      identityStatus: true,
      licenseVerified: true,
    },
  });
  const profile = await ensureChauffeurProfile(userId);
  return { user, profile };
}
