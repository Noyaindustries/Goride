import { redirect } from "next/navigation";
import { BookingPanel } from "@/components/vehicles/BookingPanel";
import { listAgencyPickupLocations } from "@/lib/agencies/pickup-locations";
import { loadBookingVehicleSnapshot } from "@/lib/booking/load-booking-vehicle";
import {
  confirmationModeLabel,
  getBookingConfirmationMode,
} from "@/lib/booking/reservation-config";
import { toPickupLocation } from "@/lib/booking-options";
import { buildSeoMetadata } from "@/lib/seo/site";

export const metadata = buildSeoMetadata({
  title: "Réserver une voiture en ligne",
  description:
    "Finalisez votre location GoRide avec calendrier de disponibilité, devis instantané, options de protection et paiement sécurisé.",
  path: "/reserver",
  noIndex: true,
});

export default async function ReserverPage({
  searchParams,
}: {
  searchParams: Promise<{
    vehicleId?: string;
    start?: string;
    end?: string;
    city?: string;
  }>;
}) {
  const params = await searchParams;
  const vehicleId = params.vehicleId?.trim();

  if (!vehicleId) {
    redirect("/recherche");
  }

  const [initialVehicle, pickups] = await Promise.all([
    loadBookingVehicleSnapshot(vehicleId),
    listAgencyPickupLocations(),
  ]);

  if (!initialVehicle) {
    redirect("/recherche");
  }

  const mode = getBookingConfirmationMode();

  return (
    <div className="booking-page">
      <div className="booking-page__inner">
        <header className="booking-page__hero">
          <p className="booking-page__hero-eyebrow">
            <i className="fas fa-gem" aria-hidden /> Réservation premium
          </p>
          <h1 className="booking-page__hero-title">Finaliser votre location</h1>
          <p className="booking-page__hero-sub">
            Parcours guidé en 4 étapes · {confirmationModeLabel(mode)} · calendrier et tarifs mis à
            jour en temps réel.
          </p>
        </header>
        <BookingPanel
          vehicleId={vehicleId}
          initialStartDate={params.start}
          initialEndDate={params.end}
          initialPickupCity={params.city}
          initialVehicle={initialVehicle}
          initialPickupLocations={pickups.map(toPickupLocation)}
        />
      </div>
    </div>
  );
}
