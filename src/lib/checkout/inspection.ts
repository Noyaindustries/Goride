import type { ReturnChecklistItem } from "@/lib/checkout/types";

export const DEFAULT_RETURN_CHECKLIST: Omit<ReturnChecklistItem, "checked">[] = [
  { id: "ext_front", label: "Face avant — état identique à la prise en main" },
  { id: "ext_rear", label: "Face arrière" },
  { id: "ext_left", label: "Côté conducteur" },
  { id: "ext_right", label: "Côté passager" },
  { id: "wheels", label: "Jantes & pneus" },
  { id: "interior", label: "Habitacle propre" },
  { id: "fuel", label: "Niveau carburant / charge conforme" },
  { id: "keys", label: "Clés & documents remis" },
];

export function mergeReturnChecklist(stored: unknown): ReturnChecklistItem[] {
  const defaults = DEFAULT_RETURN_CHECKLIST.map((item) => ({ ...item, checked: false }));
  if (!stored || !Array.isArray(stored)) return defaults;

  return defaults.map((item) => {
    const found = stored.find(
      (s) => typeof s === "object" && s !== null && (s as { id?: string }).id === item.id,
    ) as { checked?: boolean } | undefined;
    return { ...item, checked: Boolean(found?.checked) };
  });
}

export function parseReturnChecklistPayload(
  items: { id: string; checked: boolean }[],
): ReturnChecklistItem[] {
  const allowed = new Set(DEFAULT_RETURN_CHECKLIST.map((i) => i.id));
  return mergeReturnChecklist(
    items.filter((i) => allowed.has(i.id)).map((i) => ({ id: i.id, checked: i.checked })),
  );
}

export function returnChecklistComplete(items: ReturnChecklistItem[]): boolean {
  return items.every((i) => i.checked);
}
