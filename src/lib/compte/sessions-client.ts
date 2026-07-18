export type { SecuritySessionItem as AccountSessionItem } from "@/lib/compte/security-client";
export {
  fetchSecuritySessions,
  formatSessionDate,
} from "@/lib/compte/security-client";

export function sessionStats(sessions: { isCurrent: boolean }[]) {
  const current = sessions.filter((s) => s.isCurrent).length;
  return {
    total: sessions.length,
    current,
    others: sessions.length - current,
  };
}

export function sessionDeviceIcon(label: string | null): string {
  const l = (label ?? "").toLowerCase();
  if (l.includes("mobile") || l.includes("iphone") || l.includes("android")) return "fa-mobile-screen";
  if (l.includes("tablet") || l.includes("ipad")) return "fa-tablet-screen-button";
  if (l.includes("desktop") || l.includes("windows") || l.includes("mac")) return "fa-desktop";
  return "fa-laptop";
}
