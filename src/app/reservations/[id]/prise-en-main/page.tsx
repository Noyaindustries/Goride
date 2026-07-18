import { DigitalCheckinFlow } from "@/components/checkin/DigitalCheckinFlow";

export const dynamic = "force-dynamic";

export default async function PriseEnMainPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <div className="mx-auto max-w-3xl px-3 py-6 sm:px-6 sm:py-10">
      <DigitalCheckinFlow bookingId={id} />
    </div>
  );
}
