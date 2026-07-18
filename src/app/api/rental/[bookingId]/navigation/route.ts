import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { buildActiveRentalSession, setNavigationDestination } from "@/lib/rental/session";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ bookingId: string }> },
) {
  try {
    const user = await requireCurrentUser();
    const { bookingId } = await params;
    const session = await buildActiveRentalSession(user.id, bookingId);
    if (!session) {
      return NextResponse.json({ error: "Location inactive" }, { status: 404 });
    }
    return NextResponse.json({ navigation: session.navigation });
  } catch {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ bookingId: string }> },
) {
  try {
    const user = await requireCurrentUser();
    const { bookingId } = await params;
    const body = (await request.json()) as {
      label?: string;
      latitude?: number;
      longitude?: number;
    };
    if (
      typeof body.label !== "string" ||
      typeof body.latitude !== "number" ||
      typeof body.longitude !== "number"
    ) {
      return NextResponse.json({ error: "Destination invalide." }, { status: 400 });
    }

    await setNavigationDestination(user.id, bookingId, {
      label: body.label.trim(),
      latitude: body.latitude,
      longitude: body.longitude,
    });

    const session = await buildActiveRentalSession(user.id, bookingId);
    return NextResponse.json({ navigation: session?.navigation ?? null });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Navigation impossible";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
