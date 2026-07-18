import { NextResponse } from "next/server";

const PUBLIC_CORS_HEADERS = {
  "Access-Control-Allow-Headers": "Accept, Content-Type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Origin": "*",
};

export function withPublicCors(response: NextResponse): NextResponse {
  Object.entries(PUBLIC_CORS_HEADERS).forEach(([header, value]) => {
    response.headers.set(header, value);
  });

  return response;
}

export function publicCorsPreflight(): NextResponse {
  return new NextResponse(null, {
    headers: PUBLIC_CORS_HEADERS,
    status: 204,
  });
}
