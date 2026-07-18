import { HostApp } from "@/components/host/HostApp";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Espace Hôte",
  description:
    "Déposez votre annonce, gérez vos réservations et suivez vos revenus sur la plateforme GoRide.",
};

export default function HotePage() {
  return <HostApp />;
}
