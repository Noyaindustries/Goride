import { MaintenanceWorkOrderStatus, VehicleStatus } from "@prisma/client";
import { DEFAULT_CURRENCY } from "@/lib/currency";
import type {
  AdminMaintenanceData,
  MaintenanceSupplierRow,
  MaintenanceWorkOrderRow,
  PartsStockRow,
  RevisionTrackingRow,
} from "@/lib/admin/types";
import { prisma } from "@/lib/prisma";

const DEFAULT_SUPPLIERS: Omit<MaintenanceSupplierRow, "id">[] = [
  {
    name: "Garage Comoé Auto",
    specialty: "Révisions & mécanique",
    city: "Plateau, Abidjan",
    contractType: "cadre",
    avgDelayHours: 4,
    rating: 4.9,
    phone: "+225 27 20 00 00 01",
    isActive: true,
  },
  {
    name: "AutoDiag CI",
    specialty: "Diagnostic électronique",
    city: "Cocody, Abidjan",
    contractType: "cadre",
    avgDelayHours: 2,
    rating: 4.8,
    phone: "+225 27 22 00 00 02",
    isActive: true,
  },
  {
    name: "Pneu Express",
    specialty: "Pneumatiques",
    city: "Marcory, Abidjan",
    contractType: "ponctuel",
    avgDelayHours: 1,
    rating: 4.6,
    phone: null,
    isActive: true,
  },
];

const DEFAULT_PARTS = [
  { label: "Filtres huile", sku: "FLT-OIL", quantity: 82, minQuantity: 20 },
  { label: "Plaquettes de frein", sku: "BRK-PAD", quantity: 14, minQuantity: 40 },
  { label: "Pneumatiques", sku: "TIRE-STD", quantity: 8, minQuantity: 24 },
  { label: "Courroies distribution", sku: "BELT-TM", quantity: 24, minQuantity: 15 },
  { label: "Amortisseurs", sku: "SHOCK-RR", quantity: 6, minQuantity: 12 },
];

export async function ensureMaintenanceCatalog(): Promise<void> {
  const supplierCount = await prisma.maintenanceSupplier.count();
  if (supplierCount === 0) {
    for (const s of DEFAULT_SUPPLIERS) {
      await prisma.maintenanceSupplier.create({ data: s });
    }
  }
  const partsCount = await prisma.partsInventoryItem.count();
  if (partsCount === 0) {
    for (const p of DEFAULT_PARTS) {
      await prisma.partsInventoryItem.create({ data: p });
    }
  }
}

type WorkOrderWithRelations = Awaited<
  ReturnType<
    typeof prisma.maintenanceWorkOrder.findMany<{
      include: { vehicle: true; supplier: true };
    }>
  >
>[number];

function mapWorkOrder(w: WorkOrderWithRelations): MaintenanceWorkOrderRow {
  return {
    id: w.id,
    vehicleId: w.vehicleId,
    vehicleLabel: `${w.vehicle.brand} ${w.vehicle.model}`,
    licensePlate: w.vehicle.licensePlate,
    supplierName: w.supplier?.name ?? null,
    title: w.title,
    type: w.type,
    scheduledAt: w.scheduledAt.toISOString(),
    status: w.status,
    estimatedCost: w.estimatedCost,
  };
}

function revisionUrgency(
  mileage: number,
  nextServiceKm: number | null,
  status: VehicleStatus,
): RevisionTrackingRow["urgency"] {
  if (status === VehicleStatus.maintenance || status === VehicleStatus.hors_service) {
    return "immobilized";
  }
  if (nextServiceKm == null) return "ok";
  const delta = nextServiceKm - mileage;
  if (delta < 0) return "overdue";
  if (delta <= 5_000) return "soon";
  return "ok";
}

export async function buildAdminMaintenance(): Promise<AdminMaintenanceData> {
  await ensureMaintenanceCatalog();

  const now = new Date();
  const weekAhead = new Date(now);
  weekAhead.setDate(weekAhead.getDate() + 7);

  const [vehicles, reminders, parts, suppliers, workOrders] = await Promise.all([
    prisma.vehicle.findMany(),
    prisma.maintenanceReminder.findMany({
      where: { completedAt: null },
      include: { vehicle: true },
    }),
    prisma.partsInventoryItem.findMany({ orderBy: { label: "asc" } }),
    prisma.maintenanceSupplier.findMany({ orderBy: { name: "asc" } }),
    prisma.maintenanceWorkOrder.findMany({
      include: { vehicle: true, supplier: true },
      orderBy: { scheduledAt: "asc" },
    }),
  ]);

  const revisionRows: RevisionTrackingRow[] = vehicles.map((v) => {
    const nextKm = v.nextServiceKm ?? reminders.find((r) => r.vehicleId === v.id)?.dueAtKm ?? null;
    const lastKm = v.lastServiceKm;
    const urgency = revisionUrgency(v.mileage, nextKm, v.status);
    const kmOverdue = nextKm != null && v.mileage > nextKm ? v.mileage - nextKm : null;
    return {
      vehicleId: v.id,
      label: `${v.brand} ${v.model}`,
      licensePlate: v.licensePlate,
      agencyCity: v.city,
      mileage: v.mileage,
      lastServiceKm: lastKm,
      nextServiceKm: nextKm,
      kmOverdue,
      urgency,
      status: v.status,
    };
  });

  revisionRows.sort((a, b) => {
    const order = { immobilized: 0, overdue: 1, soon: 2, ok: 3 };
    return order[a.urgency] - order[b.urgency];
  });

  const partsRows: PartsStockRow[] = parts.map((p) => {
    const levelPercent =
      p.minQuantity > 0 ? Math.min(100, Math.round((p.quantity / p.minQuantity) * 100)) : 100;
    return {
      id: p.id,
      label: p.label,
      sku: p.sku,
      quantity: p.quantity,
      minQuantity: p.minQuantity,
      levelPercent,
      isLow: p.quantity < p.minQuantity,
    };
  });

  const supplierRows: MaintenanceSupplierRow[] = suppliers.map((s) => ({
    id: s.id,
    name: s.name,
    specialty: s.specialty,
    city: s.city,
    contractType: s.contractType,
    avgDelayHours: s.avgDelayHours,
    rating: s.rating,
    phone: s.phone,
    isActive: s.isActive,
  }));

  const workOrderRows = workOrders.map(mapWorkOrder);
  const upcomingSchedule = workOrderRows.filter((w) => {
    const d = new Date(w.scheduledAt);
    return d >= now && d <= weekAhead && w.status !== "completed" && w.status !== "cancelled";
  });

  const costByCategoryMap = new Map<string, number>();
  for (const w of workOrders) {
    if (w.status === MaintenanceWorkOrderStatus.cancelled) continue;
    const key = w.type;
    costByCategoryMap.set(key, (costByCategoryMap.get(key) ?? 0) + (w.estimatedCost ?? 0));
  }
  const costLabels: Record<string, string> = {
    revision: "Révisions",
    constructeur: "Constructeur",
    pneus: "Pneumatiques",
    freins: "Freins",
    batterie: "Batterie",
    autre: "Autre",
  };
  const costByCategory = [...costByCategoryMap.entries()].map(([k, amount]) => ({
    label: costLabels[k] ?? k,
    amount,
  }));

  return {
    generatedAt: now.toISOString(),
    currency: vehicles[0]?.currency ?? DEFAULT_CURRENCY,
    revisionRows,
    overdueCount: revisionRows.filter((r) => r.urgency === "overdue" || r.urgency === "immobilized")
      .length,
    parts: partsRows,
    lowStockCount: partsRows.filter((p) => p.isLow).length,
    suppliers: supplierRows,
    workOrders: workOrderRows,
    upcomingSchedule,
    costByCategory,
  };
}
