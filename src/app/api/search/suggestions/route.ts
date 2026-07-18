import { NextResponse } from "next/server";
import { prismaErrorResponse } from "@/lib/api-handler";
import { getSessionUserId } from "@/lib/session";
import { buildSearchSuggestions } from "@/lib/search/suggestions";

export async function GET() {
  try {
    const userId = await getSessionUserId();
    const suggestions = await buildSearchSuggestions(userId);
    return NextResponse.json({ suggestions });
  } catch (error) {
    return prismaErrorResponse(error, "api/search/suggestions");
  }
}
