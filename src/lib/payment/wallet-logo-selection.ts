/** Contour de sélection qui épouse le canal alpha du logo (drop-shadow CSS). */
const WAVE_VIVID = "saturate(1.2) contrast(1.06)";

export function walletLogoSelectionFilter(brand: "wave_ci" | "orange_money_ci"): string {
  if (brand === "wave_ci") {
    return [
      WAVE_VIVID,
      "drop-shadow(0 0 0 1px #12b8ed)",
      "drop-shadow(0 0 0 2.5px #12b8ed)",
      "drop-shadow(0 0 0 3.5px #12b8ed)",
      "drop-shadow(0 0 12px rgba(18, 184, 237, 0.5))",
    ].join(" ");
  }
  return [
    "drop-shadow(0 0 0 1px #ff7900)",
    "drop-shadow(0 0 0 2.5px #ff7900)",
    "drop-shadow(0 0 0 3.5px #ff7900)",
    "drop-shadow(0 0 12px rgba(255, 121, 0, 0.45))",
  ].join(" ");
}

export function walletLogoHoverFilter(brand: "wave_ci" | "orange_money_ci"): string {
  const color = brand === "wave_ci" ? "#12b8ed" : "#ff7900";
  return `drop-shadow(0 0 0 1.5px ${color})`;
}
