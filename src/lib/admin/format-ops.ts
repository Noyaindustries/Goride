export function formatRelativeTime(iso: string): string {
  const at = new Date(iso).getTime();
  const diffMs = Date.now() - at;
  if (Number.isNaN(at) || diffMs < 0) return "À l'instant";

  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "À l'instant";
  if (minutes < 60) return `Il y a ${minutes} min`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Il y a ${hours} h`;

  const days = Math.floor(hours / 24);
  return `Il y a ${days} j`;
}

export function alertSeverityClass(severity: string): string {
  if (severity === "danger") return "danger";
  if (severity === "warning") return "warn";
  if (severity === "success") return "success";
  return "info";
}

export function timelineDotClass(kind: string): string {
  if (kind === "payment") return "gld";
  if (kind === "security" || kind === "maintenance") return "warn";
  if (kind === "vehicle") return "warn";
  return "done";
}

export function occupancyBarClass(rate: number): string {
  if (rate >= 85) return "gold";
  if (rate >= 60) return "green";
  if (rate >= 40) return "amber";
  return "red";
}
