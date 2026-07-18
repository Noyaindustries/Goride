"use client";

import { usePathname } from "next/navigation";
import { SupportChatWidget } from "@/components/support/SupportChatWidget";

export function ConditionalSupportWidget() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  if (pathname.startsWith("/chauffeur")) return null;
  if (pathname.startsWith("/hote")) return null;
  if (pathname.startsWith("/support")) return null;
  if (
    pathname.startsWith("/sign-in") ||
    pathname.startsWith("/sign-up") ||
    pathname.startsWith("/mot-de-passe-oublie") ||
    pathname.startsWith("/reinitialiser-mot-de-passe")
  ) {
    return null;
  }
  return <SupportChatWidget />;
}
