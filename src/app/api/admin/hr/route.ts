import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { fetchAdminHr } from "@/lib/admin/hr-data";
import { prismaErrorResponse } from "@/lib/api-handler";

export async function GET() {
  try {
    await requireAdmin();
    const data = await fetchAdminHr();
    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof Error && error.message.includes("Accès")) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }
    return prismaErrorResponse(error, "api/admin/hr");
  }
}
