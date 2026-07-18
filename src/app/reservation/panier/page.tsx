import { BookingCartPage } from "@/components/bookings/BookingCartPage";
import { buildSeoMetadata } from "@/lib/seo/site";

export const metadata = buildSeoMetadata({
  title: "Ma sélection",
  description: "Finalisez votre sélection de véhicules GoRide en une seule commande.",
  path: "/reservation/panier",
  noIndex: true,
});

export default function ReservationPanierPage() {
  return <BookingCartPage />;
}
