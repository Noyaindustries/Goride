import { prisma } from "@/lib/prisma";

export type FleetCategoryRecord = {
  id: string;
  slug: string;
  label: string;
  sortOrder: number;
  vehicleCount?: number;
};

export const DEFAULT_FLEET_CATEGORIES: Omit<FleetCategoryRecord, "id" | "vehicleCount">[] = [
  { slug: "economique", label: "Économique", sortOrder: 0 },
  { slug: "compacte", label: "Compacte", sortOrder: 10 },
  { slug: "suv", label: "SUV", sortOrder: 20 },
  { slug: "premium", label: "Premium", sortOrder: 30 },
  { slug: "luxe", label: "Luxe", sortOrder: 40 },
  { slug: "electrique", label: "Électrique", sortOrder: 50 },
];

const SLUG_PATTERN = /^[a-z][a-z0-9_]{1,47}$/;

export function slugifyCategoryLabel(label: string): string {
  const base = label
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48);
  return base.length >= 2 ? base : "categorie";
}

export async function ensureDefaultFleetCategories(): Promise<void> {
  const count = await prisma.fleetCategory.count();
  if (count > 0) return;
  await prisma.fleetCategory.createMany({
    data: DEFAULT_FLEET_CATEGORIES.map((c) => ({
      slug: c.slug,
      label: c.label,
      sortOrder: c.sortOrder,
    })),
  });
}

export async function listFleetCategories(): Promise<FleetCategoryRecord[]> {
  await ensureDefaultFleetCategories();
  const rows = await prisma.fleetCategory.findMany({
    orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
  });
  const counts = await prisma.vehicle.groupBy({
    by: ["category"],
    _count: { category: true },
  });
  const countMap = new Map(counts.map((c) => [c.category, c._count.category]));
  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    label: r.label,
    sortOrder: r.sortOrder,
    vehicleCount: countMap.get(r.slug) ?? 0,
  }));
}

export async function isValidFleetCategorySlug(slug: string): Promise<boolean> {
  if (!SLUG_PATTERN.test(slug)) return false;
  await ensureDefaultFleetCategories();
  const row = await prisma.fleetCategory.findUnique({ where: { slug } });
  return Boolean(row);
}

export async function createFleetCategory(
  label: string,
): Promise<{ ok: true; category: FleetCategoryRecord } | { error: string; status: number }> {
  const trimmed = label.trim();
  if (trimmed.length < 2 || trimmed.length > 64) {
    return { error: "Libellé invalide (2 à 64 caractères).", status: 400 };
  }

  let slug = slugifyCategoryLabel(trimmed);
  const existingSlug = await prisma.fleetCategory.findUnique({ where: { slug } });
  if (existingSlug) {
    let suffix = 2;
    while (
      await prisma.fleetCategory.findUnique({ where: { slug: `${slug}_${suffix}` } })
    ) {
      suffix += 1;
    }
    slug = `${slug}_${suffix}`;
  }

  const maxOrder = await prisma.fleetCategory.aggregate({ _max: { sortOrder: true } });
  const sortOrder = (maxOrder._max.sortOrder ?? 0) + 10;

  const created = await prisma.fleetCategory.create({
    data: { slug, label: trimmed, sortOrder },
  });

  return {
    ok: true,
    category: {
      id: created.id,
      slug: created.slug,
      label: created.label,
      sortOrder: created.sortOrder,
      vehicleCount: 0,
    },
  };
}

export async function updateFleetCategory(
  slug: string,
  input: { label?: string; sortOrder?: number },
): Promise<{ ok: true; category: FleetCategoryRecord } | { error: string; status: number }> {
  const row = await prisma.fleetCategory.findUnique({ where: { slug } });
  if (!row) {
    return { error: "Catégorie introuvable.", status: 404 };
  }

  const data: { label?: string; sortOrder?: number } = {};

  if (input.label !== undefined) {
    const trimmed = input.label.trim();
    if (trimmed.length < 2 || trimmed.length > 64) {
      return { error: "Libellé invalide (2 à 64 caractères).", status: 400 };
    }
    data.label = trimmed;
  }

  if (input.sortOrder !== undefined) {
    if (!Number.isFinite(input.sortOrder) || input.sortOrder < 0 || input.sortOrder > 9999) {
      return { error: "Ordre d'affichage invalide.", status: 400 };
    }
    data.sortOrder = Math.round(input.sortOrder);
  }

  if (Object.keys(data).length === 0) {
    return { error: "Aucune modification fournie.", status: 400 };
  }

  const updated = await prisma.fleetCategory.update({
    where: { slug },
    data,
  });

  const vehicleCount = await prisma.vehicle.count({ where: { category: slug } });

  return {
    ok: true,
    category: {
      id: updated.id,
      slug: updated.slug,
      label: updated.label,
      sortOrder: updated.sortOrder,
      vehicleCount,
    },
  };
}

export async function deleteFleetCategory(
  slug: string,
): Promise<{ ok: true } | { error: string; status: number }> {
  const row = await prisma.fleetCategory.findUnique({ where: { slug } });
  if (!row) {
    return { error: "Catégorie introuvable.", status: 404 };
  }

  const totalCategories = await prisma.fleetCategory.count();
  if (totalCategories <= 1) {
    return { error: "Impossible de supprimer la dernière catégorie.", status: 409 };
  }

  const vehicleCount = await prisma.vehicle.count({ where: { category: slug } });
  if (vehicleCount > 0) {
    return {
      error: `Cette catégorie est utilisée par ${vehicleCount} véhicule${vehicleCount > 1 ? "s" : ""}. Réassignez-les avant suppression.`,
      status: 409,
    };
  }

  await prisma.fleetCategory.delete({ where: { slug } });
  return { ok: true };
}

export function fleetCategoryLabelMap(
  categories: FleetCategoryRecord[],
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const c of categories) {
    map[c.slug] = c.label;
  }
  return map;
}
