import { NextResponse } from "next/server";
import { getPrivacyPolicyMeta } from "@/lib/security/privacy";

export async function GET() {
  return NextResponse.json(await getPrivacyPolicyMeta());
}
