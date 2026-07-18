import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import type { AuthenticatorTransportFuture } from "@simplewebauthn/server";
import { prisma } from "@/lib/prisma";
import type { WebAuthnClientContext } from "@/lib/auth/webauthn-client-context";
import { WEBAUTHN_RP_NAME, webAuthnOrigin, webAuthnRpId } from "@/lib/auth/webauthn-config";

function rpContext(client?: WebAuthnClientContext | null) {
  return {
    rpID: client?.rpID ?? webAuthnRpId(),
    expectedOrigin: client?.expectedOrigin ?? webAuthnOrigin(),
  };
}

export async function getRegistrationOptions(
  userId: string,
  userName: string,
  clientContext?: WebAuthnClientContext | null,
) {
  const { rpID } = rpContext(clientContext);
  const existing = await prisma.webAuthnCredential.findMany({ where: { userId } });
  return generateRegistrationOptions({
    rpName: WEBAUTHN_RP_NAME,
    rpID,
    userName,
    userID: Buffer.from(userId, "utf8"),
    attestationType: "none",
    excludeCredentials: existing.map((c) => ({
      id: c.credentialId,
      transports: c.transports as AuthenticatorTransportFuture[],
    })),
    authenticatorSelection: {
      residentKey: "preferred",
      userVerification: "preferred",
      authenticatorAttachment: "platform",
    },
  });
}

export async function verifyRegistration(
  userId: string,
  response: Parameters<typeof verifyRegistrationResponse>[0]["response"],
  expectedChallenge: string,
  deviceName?: string,
  clientContext?: WebAuthnClientContext | null,
) {
  const { expectedOrigin, rpID } = rpContext(clientContext);
  const verification = await verifyRegistrationResponse({
    response,
    expectedChallenge,
    expectedOrigin,
    expectedRPID: rpID,
    requireUserVerification: false,
  });

  if (!verification.verified || !verification.registrationInfo) {
    return null;
  }

  const { credential, credentialDeviceType } = verification.registrationInfo;
  await prisma.webAuthnCredential.create({
    data: {
      userId,
      credentialId: credential.id,
      publicKey: Buffer.from(credential.publicKey),
      counter: credential.counter,
      deviceName: deviceName ?? credentialDeviceType,
      transports: credential.transports ?? [],
    },
  });
  return true;
}

export async function getAuthenticationOptions(clientContext?: WebAuthnClientContext | null) {
  const { rpID } = rpContext(clientContext);
  return generateAuthenticationOptions({
    rpID,
    userVerification: "preferred",
  });
}

export async function getAuthenticationOptionsForUser(
  userId: string,
  clientContext?: WebAuthnClientContext | null,
) {
  const { rpID } = rpContext(clientContext);
  const credentials = await prisma.webAuthnCredential.findMany({ where: { userId } });
  return generateAuthenticationOptions({
    rpID,
    allowCredentials: credentials.map((c) => ({
      id: c.credentialId,
      transports: c.transports as AuthenticatorTransportFuture[],
    })),
    userVerification: "preferred",
  });
}

export async function verifyAuthentication(
  response: Parameters<typeof verifyAuthenticationResponse>[0]["response"],
  expectedChallenge: string,
  clientContext?: WebAuthnClientContext | null,
): Promise<string | null> {
  const { expectedOrigin, rpID } = rpContext(clientContext);
  const credentialId = response.id;
  const stored = await prisma.webAuthnCredential.findUnique({
    where: { credentialId },
  });
  if (!stored) return null;

  const verification = await verifyAuthenticationResponse({
    response,
    expectedChallenge,
    expectedOrigin,
    expectedRPID: rpID,
    credential: {
      id: stored.credentialId,
      publicKey: new Uint8Array(stored.publicKey),
      counter: stored.counter,
      transports: stored.transports as AuthenticatorTransportFuture[],
    },
  });

  if (!verification.verified) return null;

  await prisma.webAuthnCredential.update({
    where: { id: stored.id },
    data: { counter: verification.authenticationInfo.newCounter },
  });

  return stored.userId;
}
