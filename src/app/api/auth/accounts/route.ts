import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { listLinkedProviders } from "@/lib/auth/accounts";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await requireCurrentUser();
    const providers = await listLinkedProviders(user.id);
    const credentials = await prisma.webAuthnCredential.findMany({
      where: { userId: user.id },
      select: { id: true, deviceName: true, createdAt: true },
    });
    return NextResponse.json({
      providers,
      biometricDevices: credentials,
      twoFactorEnabled: user.twoFactorEnabled,
    });
  } catch {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
}
