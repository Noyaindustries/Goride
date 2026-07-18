import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountReservations } from "@/components/compte/AccountReservations";

export const metadata: Metadata = {
  title: "Mes réservations",
  description: "Liste de vos locations GoRide — paiement, check-in et retour.",
};

export default function CompteReservationsPage() {
  return (
    <Suspense
      fallback={
        <div className="account-reservations">
          <div className="account-reservations__hero account-overview__hero--skeleton">
            <div className="gr-skeleton h-8 w-48" />
            <div className="gr-skeleton h-10 w-36 rounded-lg" />
          </div>
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="gr-skeleton h-36 rounded-2xl" />
            ))}
          </div>
        </div>
      }
    >
      <AccountReservations />
    </Suspense>
  );
}
