import { AuthProvider, Prisma } from "@prisma/client";
import { userExistsSelect } from "@/lib/auth/user-select";
import { prisma } from "@/lib/prisma";
import { resolveRole } from "@/lib/auth";
import { ensureDefaultProfiles } from "@/lib/auth/profiles";
import type { OAuthUserInfo } from "@/lib/auth/oauth";
import { createUniqueReferralCode } from "@/lib/promotions/referral";

function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export async function linkEmailAccount(userId: string, email: string): Promise<void> {
  await prisma.authAccount.upsert({
    where: {
      provider_providerAccountId: {
        provider: AuthProvider.email,
        providerAccountId: email.toLowerCase(),
      },
    },
    create: {
      userId,
      provider: AuthProvider.email,
      providerAccountId: email.toLowerCase(),
    },
    update: { userId },
  });
}

export async function findOrCreateOAuthUser(
  provider: AuthProvider,
  info: OAuthUserInfo,
): Promise<{ userId: string; isNew: boolean }> {
  const account = await prisma.authAccount.findUnique({
    where: {
      provider_providerAccountId: {
        provider,
        providerAccountId: info.id,
      },
    },
    select: { userId: true },
  });

  if (account) {
    const linkedUser = await prisma.user.findUnique({
      where: { id: account.userId },
      select: userExistsSelect,
    });
    if (linkedUser) {
      return { userId: linkedUser.id, isNew: false };
    }

    console.warn("[oauth] stale account link removed", {
      provider,
      providerAccountId: info.id,
      userId: account.userId,
    });
    await prisma.authAccount.deleteMany({
      where: {
        provider,
        providerAccountId: info.id,
      },
    });
  }

  const existing = await prisma.user.findUnique({
    where: { email: info.email },
    select: userExistsSelect,
  });
  let isNew = false;
  let userId: string;

  if (existing) {
    userId = existing.id;
  } else {
    try {
      const created = await prisma.user.create({
        data: {
          email: info.email,
          name: info.name,
          role: resolveRole(info.email),
          emailVerified: true,
          referralCode: await createUniqueReferralCode(info.name),
        },
      });
      try {
        await ensureDefaultProfiles(created);
      } catch (profileError) {
        console.error("[oauth] default profiles setup failed", {
          provider,
          email: info.email,
          userId: created.id,
          error: profileError,
        });
      }
      userId = created.id;
      isNew = true;
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error;
      const raced = await prisma.user.findUnique({
        where: { email: info.email },
        select: userExistsSelect,
      });
      if (!raced) throw error;
      userId = raced.id;
    }
  }

  try {
    await prisma.authAccount.upsert({
      where: {
        provider_providerAccountId: {
          provider,
          providerAccountId: info.id,
        },
      },
      create: {
        userId,
        provider,
        providerAccountId: info.id,
      },
      update: { userId },
    });
  } catch (accountError) {
    console.error("[oauth] account link failed", {
      provider,
      email: info.email,
      userId,
      error: accountError,
    });
  }

  if (provider === AuthProvider.email) {
    await linkEmailAccount(userId, info.email);
  }

  return { userId, isNew };
}

export async function listLinkedProviders(userId: string): Promise<AuthProvider[]> {
  const accounts = await prisma.authAccount.findMany({
    where: { userId },
    select: { provider: true },
  });
  return accounts.map((a) => a.provider);
}
