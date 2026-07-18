import { NextRequest } from "next/server";
import { getCalendarVersion } from "@/lib/calendar/blocks";
import { getVehicleCalendarMonth } from "@/lib/booking/calendar";
import { verifySessionTokenFull, SESSION_COOKIE } from "@/lib/session";
import { isSessionValid } from "@/lib/auth/session-manager";
import { isObjectId } from "@/lib/security/object-id";
import { isPublicCatalogVehicle } from "@/lib/security/public-catalog-vehicle";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function canAccessCalendarStream(
  request: NextRequest,
  vehicleId: string,
): Promise<boolean> {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token) {
    const verified = await verifySessionTokenFull(token);
    if (verified?.userId && (await isSessionValid(token))) return true;
  }
  return isPublicCatalogVehicle(vehicleId);
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const vehicleId = searchParams.get("vehicleId");
  const year = Number(searchParams.get("year") ?? new Date().getFullYear());
  const month = Number(searchParams.get("month") ?? new Date().getMonth() + 1);

  if (!vehicleId || !isObjectId(vehicleId)) {
    return new Response("vehicleId requis", { status: 400 });
  }

  if (!(await canAccessCalendarStream(request, vehicleId))) {
    return new Response("Accès refusé", { status: 403 });
  }

  const encoder = new TextEncoder();
  let lastVersion = "";
  let closed = false;
  let pushInFlight = false;
  let interval: ReturnType<typeof setInterval> | undefined;

  const stream = new ReadableStream({
    async start(controller) {
      const closeStream = () => {
        if (closed) return;
        closed = true;
        if (interval) clearInterval(interval);
        try {
          controller.close();
        } catch {
          // déjà fermé
        }
      };

      const safeEnqueue = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          closeStream();
        }
      };

      const push = async () => {
        if (closed || pushInFlight) return;
        pushInFlight = true;
        try {
          const version = await getCalendarVersion(vehicleId);
          if (closed) return;
          if (version !== lastVersion) {
            lastVersion = version;
            const calendar = await getVehicleCalendarMonth(vehicleId, year, month);
            if (closed) return;
            const payload = JSON.stringify({ version, calendar });
            safeEnqueue(`data: ${payload}\n\n`);
          } else {
            safeEnqueue(`: ping ${Date.now()}\n\n`);
          }
        } catch {
          safeEnqueue(`event: error\ndata: sync_failed\n\n`);
        } finally {
          pushInFlight = false;
        }
      };

      await push();
      interval = setInterval(() => void push(), 4_000);

      const onAbort = () => closeStream();
      if (request.signal.aborted) {
        onAbort();
        return;
      }
      request.signal.addEventListener("abort", onAbort, { once: true });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
