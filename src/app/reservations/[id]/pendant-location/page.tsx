import { ActiveRentalDashboard } from "@/components/rental/ActiveRentalDashboard";

export const dynamic = "force-dynamic";

export default async function PendantLocationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <div className="mx-auto max-w-5xl px-3 py-6 sm:px-6 sm:py-10">
      <ActiveRentalDashboard bookingId={id} />
    </div>
  );
}
