import { NextResponse } from "next/server";
import { getCurrentUser, toPublicUser } from "@/lib/auth";
import { ensureDefaultProfiles } from "@/lib/auth/profiles";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(null);
    }

    const profileCount = await prisma.userProfile.count({ where: { userId: user.id } });
    if (profileCount === 0 || !user.activeProfileId) {
      await ensureDefaultProfiles(user);
      const fresh = await getCurrentUser();
      return NextResponse.json(toPublicUser(fresh ?? user));
    }

    return NextResponse.json(toPublicUser(user));
  } catch (error) {
    console.error("[auth/me]", error);
    /* Ne pas renvoyer 500 : le client traite null comme « non connecté ». */
    return NextResponse.json(null);
  }
}
