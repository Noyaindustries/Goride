import { prismaErrorResponse } from "@/lib/api-handler";
import { listAgencyPickupLocations } from "@/lib/agencies/pickup-locations";
import { withPublicCache } from "@/lib/http/public-cache";

export const revalidate = 120;

export async function GET() {
  try {
    return withPublicCache(await listAgencyPickupLocations(), 120);
  } catch (error) {
    return prismaErrorResponse(error, "api/agencies/pickup");
  }
}
