import type { User } from "@prisma/client";
import { UserRole } from "@prisma/client";
import { isAccountActive } from "@/lib/auth/account-status";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/session";
import { isProduction } from "@/lib/security/production-config";

function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

function chauffeurEmails(): string[] {
  return (process.env.CHAUFFEUR_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/** En production, le rôle provient uniquement de la base (pas des listes e-mail env). */
export function resolveRole(email: string): UserRole {
  if (isProduction()) return UserRole.user;
  const normalized = email.toLowerCase();
  if (adminEmails().includes(normalized)) return UserRole.admin;
  if (chauffeurEmails().includes(normalized)) return UserRole.chauffeur;
  return UserRole.user;
}

export async function getAuthUserId(): Promise<string | null> {
  return getSessionUserId();
}

export async function requireAuthUserId(): Promise<string> {
  const userId = await getSessionUserId();
  if (!userId) {
    throw new Error("Authentification requise");
  }
  return userId;
}

export async function getCurrentUser(): Promise<User | null> {
  const userId = await getSessionUserId();
  if (!userId) return null;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !isAccountActive(user)) return null;
  return user;
}

export async function requireCurrentUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Authentification requise");
  }
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await requireCurrentUser();
  if (user.role !== UserRole.admin) {
    throw new Error("Accès administrateur requis");
  }
  return user;
}

export async function requireChauffeur(): Promise<User> {
  const user = await requireCurrentUser();
  if (user.role !== UserRole.chauffeur && user.role !== UserRole.admin) {
    throw new Error("Accès chauffeur requis");
  }
  return user;
}

export type PublicUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  phone: string | null;
  phoneVerified: boolean;
  emailVerified: boolean;
  profileType: User["profileType"];
  activeProfileId: string | null;
  identityStatus: User["identityStatus"];
  licenseVerified: boolean;
  twoFactorEnabled: boolean;
};

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    phone: user.phone,
    phoneVerified: user.phoneVerified,
    emailVerified: user.emailVerified,
    profileType: user.profileType,
    activeProfileId: user.activeProfileId,
    identityStatus: user.identityStatus,
    licenseVerified: user.licenseVerified,
    twoFactorEnabled: user.twoFactorEnabled,
  };
}
