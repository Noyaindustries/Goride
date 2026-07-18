import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { saveTutorialProgress } from "@/lib/checkin/service";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireCurrentUser();
    const { id: bookingId } = await params;
    const body = (await request.json()) as {
      completedIds?: string[];
      markComplete?: boolean;
    };

    await saveTutorialProgress({
      bookingId,
      userId: user.id,
      completedIds: body.completedIds ?? [],
      markComplete: Boolean(body.markComplete),
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Tutoriel impossible";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
