import type { RentalType } from "@/lib/booking-options";
import { prisma } from "@/lib/prisma";
import { isRentalType } from "@/lib/fleet/vehicle-pricing";
import { isServiceZone, type ServiceZone } from "@/lib/fleet/service-zones";

export type RentalZoneTariffRecord = {
  id: string;
  zone: ServiceZone;
  label: string;
  pricePerDay: number;
  defaultRentalType: RentalType;
  category: string | null;
  sortOrder: number;
  vehicleCount?: number;
};

export const DEFAULT_ZONE_TARIFFS: Omit<RentalZoneTariffRecord, "id" | "vehicleCount">[] = [
  {
    zone: "abidjan",
    label: "Abidjan — Standard",
    pricePerDay: 35_000,
    defaultRentalType: "horaire",
    category: "economique",
    sortOrder: 0,
  },
  {
    zone: "abidjan",
    label: "Abidjan — Premium",
    pricePerDay: 55_000,
    defaultRentalType: "horaire",
    category: "premium",
    sortOrder: 10,
  },
  {
    zone: "hors_abidjan",
    label: "Hors Abidjan — Standard",
    pricePerDay: 45_000,
    defaultRentalType: "horaire",
    category: "economique",
    sortOrder: 0,
  },
  {
    zone: "hors_abidjan",
    label: "Hors Abidjan — Premium",
    pricePerDay: 65_000,
    defaultRentalType: "horaire",
    category: "premium",
    sortOrder: 10,
  },
];

export async function ensureDefaultZoneTariffs(): Promise<void> {
  const count = await prisma.rentalZoneTariff.count();
  if (count > 0) return;
  await prisma.rentalZoneTariff.createMany({
    data: DEFAULT_ZONE_TARIFFS.map((t) => ({
      zone: t.zone,
      label: t.label,
      pricePerDay: t.pricePerDay,
      defaultRentalType: t.defaultRentalType,
      category: t.category,
      sortOrder: t.sortOrder,
    })),
  });
}

export async function listZoneTariffs(zone?: ServiceZone): Promise<RentalZoneTariffRecord[]> {
  await ensureDefaultZoneTariffs();
  const rows = await prisma.rentalZoneTariff.findMany({
    where: zone ? { zone } : undefined,
    orderBy: [{ zone: "asc" }, { sortOrder: "asc" }, { label: "asc" }],
  });

  const [abidjanCounts, horsCounts] = await Promise.all([
    prisma.vehicle.groupBy({
      by: ["abidjanTariffId"],
      _count: { abidjanTariffId: true },
      where: { abidjanTariffId: { not: null } },
    }),
    prisma.vehicle.groupBy({
      by: ["horsAbidjanTariffId"],
      _count: { horsAbidjanTariffId: true },
      where: { horsAbidjanTariffId: { not: null } },
    }),
  ]);

  const countMap = new Map<string, number>();
  for (const c of abidjanCounts) {
    if (c.abidjanTariffId) countMap.set(c.abidjanTariffId, c._count.abidjanTariffId);
  }
  for (const c of horsCounts) {
    if (c.horsAbidjanTariffId) countMap.set(c.horsAbidjanTariffId, c._count.horsAbidjanTariffId);
  }

  return rows.map((r) => ({
    id: r.id,
    zone: r.zone as ServiceZone,
    label: r.label,
    pricePerDay: r.pricePerDay,
    defaultRentalType: isRentalType(r.defaultRentalType) ? r.defaultRentalType : "horaire",
    category: r.category,
    sortOrder: r.sortOrder,
    vehicleCount: countMap.get(r.id) ?? 0,
  }));
}

export async function getZoneTariffById(
  id: string,
): Promise<RentalZoneTariffRecord | null> {
  const row = await prisma.rentalZoneTariff.findUnique({ where: { id } });
  if (!row || !isServiceZone(row.zone)) return null;
  return {
    id: row.id,
    zone: row.zone,
    label: row.label,
    pricePerDay: row.pricePerDay,
    defaultRentalType: isRentalType(row.defaultRentalType) ? row.defaultRentalType : "horaire",
    category: row.category,
    sortOrder: row.sortOrder,
  };
}

export async function createZoneTariff(input: {
  zone: string;
  label: string;
  pricePerDay: number;
  defaultRentalType?: string;
  category?: string | null;
}): Promise<{ ok: true; tariff: RentalZoneTariffRecord } | { error: string; status: number }> {
  if (!isServiceZone(input.zone)) {
    return { error: "Zone invalide (abidjan ou hors_abidjan).", status: 400 };
  }
  const trimmed = input.label.trim();
  if (trimmed.length < 2 || trimmed.length > 80) {
    return { error: "Libellé invalide (2 à 80 caractères).", status: 400 };
  }
  if (!Number.isFinite(input.pricePerDay) || input.pricePerDay < 1000 || input.pricePerDay > 10_000_000) {
    return { error: "Tarif invalide.", status: 400 };
  }
  const defaultRentalType =
    input.defaultRentalType && isRentalType(input.defaultRentalType)
      ? input.defaultRentalType
      : "horaire";

  const maxOrder = await prisma.rentalZoneTariff.aggregate({
    where: { zone: input.zone },
    _max: { sortOrder: true },
  });
  const sortOrder = (maxOrder._max.sortOrder ?? 0) + 10;

  const created = await prisma.rentalZoneTariff.create({
    data: {
      zone: input.zone,
      label: trimmed,
      pricePerDay: Math.round(input.pricePerDay),
      defaultRentalType,
      category: input.category?.trim() || null,
      sortOrder,
    },
  });

  return {
    ok: true,
    tariff: {
      id: created.id,
      zone: created.zone as ServiceZone,
      label: created.label,
      pricePerDay: created.pricePerDay,
      defaultRentalType,
      category: created.category,
      sortOrder: created.sortOrder,
      vehicleCount: 0,
    },
  };
}

export async function updateZoneTariff(
  id: string,
  input: {
    label?: string;
    pricePerDay?: number;
    defaultRentalType?: string;
    category?: string | null;
    sortOrder?: number;
  },
): Promise<{ ok: true; tariff: RentalZoneTariffRecord } | { error: string; status: number }> {
  const row = await prisma.rentalZoneTariff.findUnique({ where: { id } });
  if (!row) return { error: "Grille introuvable.", status: 404 };

  const data: {
    label?: string;
    pricePerDay?: number;
    defaultRentalType?: string;
    category?: string | null;
    sortOrder?: number;
  } = {};

  if (input.label !== undefined) {
    const trimmed = input.label.trim();
    if (trimmed.length < 2 || trimmed.length > 80) {
      return { error: "Libellé invalide.", status: 400 };
    }
    data.label = trimmed;
  }
  if (input.pricePerDay !== undefined) {
    if (!Number.isFinite(input.pricePerDay) || input.pricePerDay < 1000 || input.pricePerDay > 10_000_000) {
      return { error: "Tarif invalide.", status: 400 };
    }
    data.pricePerDay = Math.round(input.pricePerDay);
  }
  if (input.defaultRentalType !== undefined) {
    if (!isRentalType(input.defaultRentalType)) {
      return { error: "Créneau invalide.", status: 400 };
    }
    data.defaultRentalType = input.defaultRentalType;
  }
  if (input.category !== undefined) {
    data.category = input.category?.trim() || null;
  }
  if (input.sortOrder !== undefined) {
    if (!Number.isFinite(input.sortOrder) || input.sortOrder < 0 || input.sortOrder > 9999) {
      return { error: "Ordre invalide.", status: 400 };
    }
    data.sortOrder = Math.round(input.sortOrder);
  }
  if (Object.keys(data).length === 0) {
    return { error: "Aucune modification.", status: 400 };
  }

  const updated = await prisma.rentalZoneTariff.update({ where: { id }, data });
  const vehicleCount = await prisma.vehicle.count({
    where: {
      OR: [{ abidjanTariffId: id }, { horsAbidjanTariffId: id }],
    },
  });

  return {
    ok: true,
    tariff: {
      id: updated.id,
      zone: updated.zone as ServiceZone,
      label: updated.label,
      pricePerDay: updated.pricePerDay,
      defaultRentalType: isRentalType(updated.defaultRentalType)
        ? updated.defaultRentalType
        : "horaire",
      category: updated.category,
      sortOrder: updated.sortOrder,
      vehicleCount,
    },
  };
}

export async function deleteZoneTariff(
  id: string,
): Promise<{ ok: true } | { error: string; status: number }> {
  const row = await prisma.rentalZoneTariff.findUnique({ where: { id } });
  if (!row) return { error: "Grille introuvable.", status: 404 };

  const linked = await prisma.vehicle.count({
    where: {
      OR: [{ abidjanTariffId: id }, { horsAbidjanTariffId: id }],
    },
  });
  if (linked > 0) {
    return {
      error: `Cette grille est liée à ${linked} véhicule${linked > 1 ? "s" : ""}. Changez leur tarif avant suppression.`,
      status: 409,
    };
  }

  await prisma.rentalZoneTariff.delete({ where: { id } });
  return { ok: true };
}
