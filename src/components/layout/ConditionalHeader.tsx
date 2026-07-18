"use client";

import { usePathname } from "next/navigation";
import { usesMarketingSiteNav } from "@/lib/marketing-site-routes";
import { Header } from "./Header";

export function ConditionalHeader() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  if (pathname.startsWith("/chauffeur")) return null;
  if (pathname.startsWith("/hote")) return null;
  if (pathname.startsWith("/reservation/panier")) return null;
  if (pathname === "/") return null;
  if (usesMarketingSiteNav(pathname)) return null;
  if (
    pathname.startsWith("/sign-in") ||
    pathname.startsWith("/sign-up") ||
    pathname.startsWith("/mot-de-passe-oublie") ||
    pathname.startsWith("/reinitialiser-mot-de-passe")
  ) {
    return null;
  }
  return <Header />;
}
