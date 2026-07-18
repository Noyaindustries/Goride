import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { approveHostListing } from "@/lib/host/create-vehicle";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = (await request.json()) as { approve?: boolean; note?: string };
    if (typeof body.approve !== "boolean") {
      return NextResponse.json({ error: "Champ approve requis." }, { status: 400 });
    }
    const vehicle = await approveHostListing(id, body.approve, body.note);
    return NextResponse.json({
      id: vehicle.id,
      listingStatus: vehicle.listingStatus,
      status: vehicle.status,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erreur";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
