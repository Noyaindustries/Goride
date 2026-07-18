import { IdentityStatus, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/** Première création d’annonce hôte (POST /api/host/vehicles). */
export function isHostOnboardingMutation(pathname: string, method: string): boolean {
  return pathname === "/api/host/vehicles" && method.toUpperCase() === "POST";
}

export async function userCanAccessHostApi(
  userId: string,
  role: UserRole,
  pathname: string,
  method: string,
): Promise<boolean> {
  if (role === UserRole.admin) return true;

  if (isHostOnboardingMutation(pathname, method)) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { identityStatus: true },
    });
    return user?.identityStatus === IdentityStatus.verifie;
  }

  const owned = await prisma.vehicle.findFirst({
    where: { ownerId: userId },
    select: { id: true },
  });
  return !!owned;
}
