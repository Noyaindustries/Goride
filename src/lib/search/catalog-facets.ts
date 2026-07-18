import { VehicleStatus } from "@prisma/client";
import { CATEGORY_OPTIONS } from "@/lib/home-search";
import { formatCategory } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export type CatalogSearchFacets = {
  brands: string[];
  models: { brand: string; model: string; label: string }[];
  categories: { value: string; label: string }[];
  hints: string[];
};

export async function getCatalogSearchFacets(): Promise<CatalogSearchFacets> {
  const vehicles = await prisma.vehicle.findMany({
    where: {
      listingStatus: "publie",
      status: VehicleStatus.disponible,
    },
    select: { brand: true, model: true, category: true },
    orderBy: [{ brand: "asc" }, { model: "asc" }],
  });

  const brandSet = new Set<string>();
  const modelMap = new Map<string, { brand: string; model: string; label: string }>();

  for (const v of vehicles) {
    const brand = v.brand.trim();
    const model = v.model.trim();
    if (brand) brandSet.add(brand);
    const key = `${brand}|${model}`;
    if (!modelMap.has(key)) {
      modelMap.set(key, { brand, model, label: `${brand} ${model}`.trim() });
    }
  }

  const brands = [...brandSet].sort((a, b) => a.localeCompare(b, "fr"));
  const models = [...modelMap.values()].sort((a, b) => a.label.localeCompare(b.label, "fr"));

  const categories = CATEGORY_OPTIONS.filter((o) => o.value).map((o) => ({
    value: o.value,
    label: o.label,
  }));

  const categoryLabels = categories.map((c) => c.label);
  const hints = [...new Set([...brands, ...models.map((m) => m.label), ...categoryLabels])].sort((a, b) =>
    a.localeCompare(b, "fr"),
  );

  return { brands, models, categories, hints };
}

/** Associe une saisie libre à une catégorie catalogue si elle correspond au libellé ou à la valeur. */
export function matchCategoryFromQuery(query: string): string | undefined {
  const needle = query.trim().toLowerCase();
  if (!needle) return undefined;

  for (const opt of CATEGORY_OPTIONS) {
    if (!opt.value) continue;
    if (opt.value === needle) return opt.value;
    if (opt.label.toLowerCase() === needle) return opt.value;
    if (opt.label.toLowerCase().includes(needle) && needle.length >= 3) return opt.value;
  }

  for (const opt of CATEGORY_OPTIONS) {
    if (!opt.value) continue;
    if (formatCategory(opt.value).toLowerCase() === needle) return opt.value;
  }

  return undefined;
}
