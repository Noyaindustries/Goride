"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { parseCatalogRentalType } from "@/lib/public/services-content";

const VehicleCatalogInner = dynamic(
  () =>
    import("@/components/vehicles/VehicleCatalogInner").then((m) => m.VehicleCatalogInner),
  {
    ssr: false,
    loading: () => (
      <div className="gr-vehicle-grid">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-80 animate-pulse rounded-2xl bg-zinc-200" />
        ))}
      </div>
    ),
  },
);

export function VehicleCatalog() {
  const searchParams = useSearchParams();
  const initialFilters = {
    category: searchParams.get("category") ?? "",
    city: searchParams.get("city") ?? "",
    start: searchParams.get("start") ?? "",
    end: searchParams.get("end") ?? "",
    rentalType: parseCatalogRentalType(searchParams.get("rentalType")),
  };

  return <VehicleCatalogInner initialFilters={initialFilters} />;
}
