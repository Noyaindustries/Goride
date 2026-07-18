import { PrismaClient, UserRole } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();
const email = "admin@demo.goride.fr";

async function main() {
  const password = process.env.DEMO_ADMIN_PASSWORD ?? "GoRide2026!";
  const passwordHash = await hash(password, 12);

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  const user = existing
    ? await prisma.user.update({
        where: { email },
        data: { passwordHash, role: UserRole.admin },
        select: { id: true, email: true, role: true },
      })
    : await prisma.user.create({
        data: {
          email,
          name: "Admin Démo",
          passwordHash,
          role: UserRole.admin,
          identityStatus: "verifie",
          licenseVerified: true,
          referralCode: `ADM${Date.now().toString(36).toUpperCase()}`,
        },
        select: { id: true, email: true, role: true },
      });

  console.log("Compte admin prêt pour les tests:", user);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
