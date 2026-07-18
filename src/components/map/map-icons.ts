import L from "leaflet";

const STATUS_COLORS: Record<string, string> = {
  disponible: "#059669",
  reserve: "#d97706",
  en_location: "#0284c7",
  maintenance: "#ea580c",
  hors_service: "#71717a",
};

export function vehicleDivIcon(status: string, available: boolean, liveGps: boolean) {
  const color = available ? (STATUS_COLORS[status] ?? "#059669") : "#71717a";
  const pulse = liveGps ? "animation:pulse 2s infinite;" : "";
  const tag = "div";
  const open = "<" + tag;
  const close = "</" + tag + ">";
  return L.divIcon({
    className: "",
    html: `${open} style="width:28px;height:28px;border-radius:50%;background:${color};border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,.35);${pulse}">${close}`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

export function chargingDivIcon(available: number, total: number) {
  const ok = available > 0;
  const tag = "div";
  const open = "<" + tag;
  const close = "</" + tag + ">";
  return L.divIcon({
    className: "",
    html: `${open} style="width:32px;height:32px;border-radius:8px;background:${ok ? "#facc15" : "#a1a1aa"};border:2px solid white;display:flex;align-items:center;justify-content:center;font-size:14px;box-shadow:0 2px 6px rgba(0,0,0,.3);">⚡${close}`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}
