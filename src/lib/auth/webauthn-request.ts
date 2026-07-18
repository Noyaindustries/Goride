import type { NextRequest } from "next/server";
import { isGoRideMobileClient } from "@/lib/auth/session-request";
import {
  resolveWebAuthnClientContext,
  type WebAuthnClientContext,
} from "@/lib/auth/webauthn-client-context";

export function webAuthnContextFromRequest(
  request: NextRequest,
): WebAuthnClientContext | null {
  if (!isGoRideMobileClient(request)) return null;
  return resolveWebAuthnClientContext(request.headers.get("origin"));
}

export function requireMobileWebAuthnContext(request: NextRequest): WebAuthnClientContext | null {
  if (!isGoRideMobileClient(request)) return null;
  const ctx = resolveWebAuthnClientContext(request.headers.get("origin"));
  if (!ctx) {
    throw new Error("Origine WebAuthn non autorisée pour l'app mobile.");
  }
  return ctx;
}
