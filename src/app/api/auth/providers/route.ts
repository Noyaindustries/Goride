import { NextResponse } from "next/server";
import { getAuthProvidersStatus } from "@/lib/auth/auth-providers";

export async function GET() {
  return NextResponse.json(getAuthProvidersStatus());
}
