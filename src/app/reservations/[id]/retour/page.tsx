import { Suspense } from "react";
import { DigitalCheckoutFlow } from "@/components/checkout/DigitalCheckoutFlow";

export const dynamic = "force-dynamic";

export default async function RetourVehiculePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <div className="mx-auto max-w-3xl px-3 py-6 sm:px-6 sm:py-10">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-zinc-200" />}>
        <DigitalCheckoutFlow bookingId={id} />
      </Suspense>
    </div>
  );
}
