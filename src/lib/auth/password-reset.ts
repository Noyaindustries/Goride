import { createHash, randomBytes } from "crypto";
import { linkEmailAccount } from "@/lib/auth/accounts";
import { revokeAllSessionsExcept } from "@/lib/auth/session-manager";
import {
  buildPasswordResetUrl,
  passwordResetEmailContent,
  sendTransactionalEmail,
} from "@/lib/email/send-transactional";
import { hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";

const RESET_TTL_MS = 60 * 60 * 1000;

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function hashResetToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function generatePasswordResetToken(): string {
  return randomBytes(32).toString("base64url");
}

const GENERIC_OK_MESSAGE =
  "Si un compte existe avec cet e-mail, vous recevrez un lien de réinitialisation sous peu.";

export type RequestPasswordResetResult = {
  message: string;
  devResetUrl?: string;
};

/** Demande de réinitialisation (ne révèle pas si l’e-mail existe). */
export async function requestPasswordReset(email: string): Promise<RequestPasswordResetResult> {
  const normalized = normalizeEmail(email);
  if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return { message: "Adresse e-mail invalide." };
  }

  const user = await prisma.user.findUnique({
    where: { email: normalized },
    select: { id: true, email: true, passwordHash: true },
  });

  if (!user) {
    return { message: GENERIC_OK_MESSAGE };
  }

  const rawToken = generatePasswordResetToken();
  const tokenHash = hashResetToken(rawToken);
  const expiresAt = new Date(Date.now() + RESET_TTL_MS);

  await prisma.passwordResetToken.deleteMany({ where: { email: normalized } });
  await prisma.passwordResetToken.create({
    data: { email: normalized, tokenHash, expiresAt },
  });

  const resetUrl = buildPasswordResetUrl(rawToken);
  const content = passwordResetEmailContent(resetUrl);
  const mail = await sendTransactionalEmail({
    to: normalized,
    ...content,
  });

  return {
    message: GENERIC_OK_MESSAGE,
    ...(mail.devPreview ? { devResetUrl: resetUrl } : {}),
  };
}

export type ConfirmPasswordResetResult =
  | { ok: true; message: string }
  | { ok: false; error: string };

export async function confirmPasswordReset(
  rawToken: string,
  newPassword: string,
): Promise<ConfirmPasswordResetResult> {
  const token = rawToken.trim();
  if (!token) {
    return { ok: false, error: "Lien invalide ou expiré." };
  }
  if (newPassword.length < 8) {
    return { ok: false, error: "Le mot de passe doit contenir au moins 8 caractères." };
  }

  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashResetToken(token) },
  });

  if (!record || record.expiresAt < new Date()) {
    return { ok: false, error: "Lien invalide ou expiré. Demandez un nouveau lien." };
  }

  const user = await prisma.user.findUnique({
    where: { email: record.email },
    select: { id: true, email: true },
  });

  if (!user) {
    await prisma.passwordResetToken.deleteMany({ where: { email: record.email } });
    return { ok: false, error: "Compte introuvable." };
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash, emailVerified: true },
  });

  await linkEmailAccount(user.id, user.email);

  await prisma.passwordResetToken.deleteMany({ where: { email: record.email } });
  await revokeAllSessionsExcept(user.id);

  return { ok: true, message: "Mot de passe mis à jour. Vous pouvez vous connecter." };
}
