import { NextResponse } from "next/server";

/** Réponses catalogue / marketing mises en cache CDN et navigateur (stale-while-revalidate). */
export function withPublicCache<T>(body: T, maxAgeSec = 60): NextResponse {
  return NextResponse.json(body, {
    headers: {
      "Cache-Control": `public, s-maxage=${maxAgeSec}, stale-while-revalidate=${maxAgeSec * 5}`,
    },
  });
}
