import { NextResponse } from "next/server";
import { getVapidPublicKey, isPushConfigured } from "@/lib/security/web-push";

export async function GET() {
  const key = getVapidPublicKey();
  return NextResponse.json({
    configured: isPushConfigured(),
    publicKey: key,
  });
}
