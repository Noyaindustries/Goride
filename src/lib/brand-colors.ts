/** Couleurs de marque — garder synchronisé avec `src/styles/goride-theme.css` */
export const GORIDE_BRAND = {
  bg: "#0F172A",
  bgSoft: "#1E293B",
  bgMuted: "#334155",
  accent: "#F59E0B",
  accentLight: "#FBBF24",
  accentDark: "#D97706",
  accentRgb: "245, 158, 11",
  onAccent: "#0F172A",
  onBg: "#F8FAFC",
  muted: "#94A3B8",
} as const;

export function gorideAccentAlpha(alpha: number): string {
  return `rgba(${GORIDE_BRAND.accentRgb}, ${alpha})`;
}
