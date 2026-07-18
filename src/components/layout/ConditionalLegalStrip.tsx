"use client";

import { usePathname } from "next/navigation";
import { SiteLegalStrip } from "./SiteLegalStrip";

const HIDDEN_PREFIXES = [
  "/admin",
  "/chauffeur",
  "/hote",
  "/sign-in",
  "/sign-up",
  "/mot-de-passe-oublie",
  "/reinitialiser-mot-de-passe",
];

export function ConditionalLegalStrip() {
  const pathname = usePathname();
  if (pathname === "/") return null;
  if (HIDDEN_PREFIXES.some((p) => pathname.startsWith(p))) return null;
  return <SiteLegalStrip />;
}
