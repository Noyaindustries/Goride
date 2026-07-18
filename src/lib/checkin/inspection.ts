import type { InspectionChecklistItem } from "@/lib/checkin/types";

export const DEFAULT_INSPECTION_CHECKLIST: Omit<InspectionChecklistItem, "checked">[] = [
  { id: "ext_front", label: "Face avant (pare-chocs, capot)" },
  { id: "ext_rear", label: "Face arrière" },
  { id: "ext_left", label: "Côté conducteur" },
  { id: "ext_right", label: "Côté passager" },
  { id: "wheels", label: "Jantes & pneus" },
  { id: "interior", label: "Habitacle & sièges" },
  { id: "dashboard", label: "Tableau de bord & témoins" },
  { id: "fuel", label: "Niveau carburant / charge" },
];

export function mergeChecklist(stored: unknown): InspectionChecklistItem[] {
  const defaults = DEFAULT_INSPECTION_CHECKLIST.map((item) => ({
    ...item,
    checked: false,
  }));
  if (!stored || !Array.isArray(stored)) return defaults;

  return defaults.map((item) => {
    const found = stored.find(
      (s) => typeof s === "object" && s !== null && (s as { id?: string }).id === item.id,
    ) as { checked?: boolean } | undefined;
    return { ...item, checked: Boolean(found?.checked) };
  });
}

export function parseChecklistPayload(
  items: { id: string; checked: boolean }[],
): InspectionChecklistItem[] {
  const allowed = new Set(DEFAULT_INSPECTION_CHECKLIST.map((i) => i.id));
  return mergeChecklist(
    items.filter((i) => allowed.has(i.id)).map((i) => ({ id: i.id, checked: i.checked })),
  );
}

export function checklistComplete(items: InspectionChecklistItem[]): boolean {
  return items.every((i) => i.checked);
}
