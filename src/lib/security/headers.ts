import type { NextResponse } from "next/server";

const isProd = process.env.NODE_ENV === "production";

export function applySecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(self), microphone=(self), geolocation=(self)");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  response.headers.set("Cross-Origin-Resource-Policy", "same-site");
  response.headers.set("X-DNS-Prefetch-Control", "off");
  response.headers.set("X-Permitted-Cross-Domain-Policies", "none");
  if (isProd) {
    response.headers.set("Origin-Agent-Cluster", "?1");
  }

  if (isProd) {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=63072000; includeSubDomains; preload",
    );
  }

  // React / Next.js (Turbopack HMR) utilisent eval() en développement uniquement.
  const scriptSrc = isProd
    ? "'self' 'unsafe-inline' https://js.stripe.com"
    : "'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com";

  const csp = [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https://images.unsplash.com https://*.public.blob.vercel-storage.com https://*.private.blob.vercel-storage.com https://*.tile.openstreetmap.org https://api.qrserver.com",
    "media-src 'self' blob: https://*.public.blob.vercel-storage.com https://*.private.blob.vercel-storage.com",
    isProd
      ? "connect-src 'self' https://api.stripe.com https://*.stripe.com https://nominatim.openstreetmap.org https://router.project-osrm.org"
      : "connect-src 'self' https://api.stripe.com https://*.stripe.com https://nominatim.openstreetmap.org https://router.project-osrm.org http://localhost:* ws://localhost:* wss://localhost:*",
    "frame-src 'self' https://js.stripe.com https://hooks.stripe.com",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isProd ? ["upgrade-insecure-requests"] : []),
  ].join("; ");

  response.headers.set("Content-Security-Policy", csp);
  return response;
}
