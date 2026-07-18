import { createHash, randomBytes } from "crypto";
import * as OTPAuth from "otpauth";
import { prisma } from "@/lib/prisma";
import { decryptSensitive, encryptSensitive, isEncrypted } from "@/lib/security/encryption";

const ISSUER = "GoRide";

export function generateTotpSecret(email: string): { secret: string; uri: string } {
  const secret = new OTPAuth.Secret({ size: 20 });
  const totp = new OTPAuth.TOTP({
    issuer: ISSUER,
    label: email,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret,
  });
  return { secret: secret.base32, uri: totp.toString() };
}

export function verifyTotpCode(secret: string, code: string): boolean {
  const totp = new OTPAuth.TOTP({
    issuer: ISSUER,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(secret),
  });
  const delta = totp.validate({ token: code.replace(/\s/g, ""), window: 1 });
  return delta !== null;
}

export function generateBackupCodes(count = 8): string[] {
  return Array.from({ length: count }, () =>
    randomBytes(4).toString("hex").toUpperCase().match(/.{1,4}/g)!.join("-"),
  );
}

function hashBackupCode(code: string): string {
  return createHash("sha256").update(code.replace(/\s|-/g, "").toUpperCase()).digest("hex");
}

export async function enableTwoFactor(
  userId: string,
  secret: string,
  code: string,
): Promise<{ backupCodes: string[] } | null> {
  if (!verifyTotpCode(secret, code)) return null;
  const backupCodes = generateBackupCodes();
  await prisma.user.update({
    where: { id: userId },
    data: {
      twoFactorEnabled: true,
      twoFactorSecret: encryptSensitive(secret),
      backupCodes: backupCodes.map(hashBackupCode),
    },
  });
  return { backupCodes };
}

export async function verifyTwoFactorLogin(userId: string, code: string): Promise<boolean> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user?.twoFactorEnabled || !user.twoFactorSecret) return false;

  const secret = isEncrypted(user.twoFactorSecret)
    ? decryptSensitive(user.twoFactorSecret)
    : user.twoFactorSecret;
  if (verifyTotpCode(secret, code)) return true;

  const normalized = hashBackupCode(code);
  if (user.backupCodes.includes(normalized)) {
    await prisma.user.update({
      where: { id: userId },
      data: { backupCodes: user.backupCodes.filter((c) => c !== normalized) },
    });
    return true;
  }
  return false;
}

export async function disableTwoFactor(userId: string): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: {
      twoFactorEnabled: false,
      twoFactorSecret: null,
      backupCodes: [],
    },
  });
}
