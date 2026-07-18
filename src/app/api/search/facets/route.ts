import { NextResponse } from "next/server";
import { prismaErrorResponse } from "@/lib/api-handler";
import { getCatalogSearchFacets } from "@/lib/search/catalog-facets";

export async function GET() {
  try {
    const facets = await getCatalogSearchFacets();
    return NextResponse.json(facets);
  } catch (error) {
    return prismaErrorResponse(error, "api/search/facets GET");
  }
}
