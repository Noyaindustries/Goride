import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { fetchAdminInbox } from "@/lib/admin/inbox-data";
import { prismaErrorResponse } from "@/lib/api-handler";

export async function GET() {
  try {
    await requireAdmin();
    const inbox = await fetchAdminInbox();
    return NextResponse.json(inbox);
  } catch (error) {
    if (error instanceof Error && error.message.includes("Accès")) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }
    return prismaErrorResponse(error, "api/admin/inbox");
  }
}
