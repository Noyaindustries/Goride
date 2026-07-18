import { AccountStatus, UserRole } from "@prisma/client";
import { revokeAllSessionsExcept } from "@/lib/auth/session-manager";
import { prisma } from "@/lib/prisma";

const adminUserSelect = {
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
} as const;

type AdminUserRecord = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  profileType: string;
  identityStatus: string;
  phoneVerified: boolean;
  emailVerified: boolean;
  accountStatus: AccountStatus;
  createdAt: Date;
  _count: { bookings: number };
};

export type AdminUserResponse = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  profileType: string;
  identityStatus: string;
  phoneVerified: boolean;
  emailVerified: boolean;
  accountStatus: AccountStatus;
  bookingsCount: number;
  createdAt: string;
};

export function mapAdminUserResponse(user: AdminUserRecord): AdminUserResponse {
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

export async function assertAdminCanManageUser(adminId: string, targetId: string) {
  if (adminId === targetId) {
    throw new Error("Action impossible sur votre propre compte.");
  }

  const target = await prisma.user.findUnique({
    where: { id: targetId },
    select: { role: true, accountStatus: true },
  });
  if (!target) {
    throw new Error("Utilisateur introuvable.");
  }
  if (target.role === UserRole.admin) {
    throw new Error("Impossible de modifier un compte administrateur.");
  }
  if (target.accountStatus === AccountStatus.deleted) {
    throw new Error("Ce compte est déjà supprimé.");
  }

  return target;
}

export async function setUserAccountStatus(
  adminId: string,
  userId: string,
  status: typeof AccountStatus.active | typeof AccountStatus.blocked,
): Promise<AdminUserResponse> {
  await assertAdminCanManageUser(adminId, userId);

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { accountStatus: status },
    select: adminUserSelect,
  });

  if (status === AccountStatus.blocked) {
    await revokeAllSessionsExcept(userId);
  }

  return mapAdminUserResponse(updated);
}

export async function softDeleteUser(adminId: string, userId: string): Promise<AdminUserResponse> {
  await assertAdminCanManageUser(adminId, userId);

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      accountStatus: AccountStatus.deleted,
      name: "Compte supprimé",
      email: `deleted+${userId}@deleted.gorideci.local`,
      phone: null,
      passwordHash: null,
      twoFactorEnabled: false,
      twoFactorSecret: null,
      backupCodes: [],
    },
    select: adminUserSelect,
  });

  await revokeAllSessionsExcept(userId);
  return mapAdminUserResponse(updated);
}
