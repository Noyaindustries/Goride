import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { VehicleDetailView } from "@/components/vehicles/VehicleDetailView";
import { breadcrumbNode, vehicleProductNode, withJsonLdGraph } from "@/lib/seo/json-ld";
import { buildVehicleSeoMetadata, getVehicleSeoSnapshot } from "@/lib/seo/vehicle";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const vehicle = await getVehicleSeoSnapshot(id);
  return buildVehicleSeoMetadata(vehicle);
}

export default async function VehicleDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ start?: string; end?: string; city?: string; rentalType?: string }>;
}) {
  const { id } = await params;
  const { start, end, city, rentalType } = await searchParams;
  const vehicleSeo = await getVehicleSeoSnapshot(id);

  return (
    <div className="mx-auto max-w-6xl px-3 py-6 max-[380px]:px-3 sm:px-6 sm:py-10">
      {vehicleSeo ? (
        <JsonLd
          data={withJsonLdGraph([
            vehicleProductNode({
              id: vehicleSeo.id,
              name: vehicleSeo.name,
              description: vehicleSeo.description,
              image: vehicleSeo.image,
              price: vehicleSeo.price,
              currency: vehicleSeo.currency,
              brand: vehicleSeo.brand,
              model: vehicleSeo.model,
              category: vehicleSeo.category,
              url: `/vehicules/${vehicleSeo.id}`,
              available: vehicleSeo.available,
            }),
            breadcrumbNode([
              { name: "Accueil", path: "/" },
              { name: "Véhicules", path: "/vehicules" },
              { name: vehicleSeo.name, path: `/vehicules/${vehicleSeo.id}` },
            ]),
          ])}
        />
      ) : null}
      <VehicleDetailView
        vehicleId={id}
        initialStart={start}
        initialEnd={end}
        initialCity={city}
        initialRentalType={rentalType}
      />
    </div>
  );
}
