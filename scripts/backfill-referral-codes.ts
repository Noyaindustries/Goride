/**
 * Assigne un code de parrainage unique à chaque utilisateur sans code.
 * Requis avant `prisma db push` si l'index unique User_referralCode_key échoue (E11000).
 */
import { PrismaClient } from "@prisma/client";
import {
  buildReferralCodeForUser,
} from "../src/lib/promotions/referral";
import { REFERRAL_CONFIG } from "../src/lib/promotions/config";

const prisma = new PrismaClient();

async function uniqueCodeForUser(userId: string, name: string): Promise<string> {
  let code = buildReferralCodeForUser(userId, name);
  for (let attempt = 0; attempt < 10; attempt++) {
    const exists = await prisma.user.findUnique({ where: { referralCode: code } });
    if (!exists) return code;
    code = `${REFERRAL_CONFIG.codePrefix}${userId.slice(-6).toUpperCase()}${attempt}`;
  }
  return `${REFERRAL_CONFIG.codePrefix}${userId}`;
}

async function main() {
  // MongoDB : champ absent ≠ null pour Prisma — on filtre côté app.
  const allUsers = await prisma.user.findMany({
    select: { id: true, name: true, referralCode: true },
  });
  const users = allUsers.filter((u) => !u.referralCode?.trim());

  if (users.length === 0) {
    console.log("Aucun utilisateur sans code de parrainage.");
    return;
  }

  console.log(`${users.length} utilisateur(s) à mettre à jour…`);

  for (const user of users) {
    const code = await uniqueCodeForUser(user.id, user.name);
    // Mise à jour ciblée : évite de relire des documents legacy (ex. passwordHash null).
    await prisma.$runCommandRaw({
      update: "User",
      updates: [
        {
          q: { _id: { $oid: user.id } },
          u: { $set: { referralCode: code } },
        },
      ],
    });
    console.log(`  ${user.id} → ${code}`);
  }

  console.log("Backfill terminé.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
