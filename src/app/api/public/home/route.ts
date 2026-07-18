import { prismaErrorResponse } from "@/lib/api-handler";
import { getCachedPublicHomePayload } from "@/lib/cache/public-data";
import { publicCorsPreflight, withPublicCors } from "@/lib/http/public-cors";
import { withPublicCache } from "@/lib/http/public-cache";

export const revalidate = 60;

export async function GET() {
  try {
    return withPublicCors(withPublicCache(await getCachedPublicHomePayload(), 60));
  } catch (error) {
    return withPublicCors(prismaErrorResponse(error, "api/public/home"));
  }
}

export function OPTIONS() {
  return publicCorsPreflight();
}
