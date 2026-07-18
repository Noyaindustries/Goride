import { formatPrice } from "@/lib/format";

type BookingPromotionBadgesProps = {
  discountAmount: number;
  currency: string;
  labels: string[];
  compact?: boolean;
};

export function BookingPromotionBadges({
  discountAmount,
  currency,
  labels,
  compact = false,
}: BookingPromotionBadgesProps) {
  if (discountAmount <= 0 && labels.length === 0) return null;

  return (
    <div className={`space-y-1 ${compact ? "text-[11px]" : "text-xs"}`}>
      {discountAmount > 0 ? (
        <p className="font-medium text-emerald-700">
          −{formatPrice(discountAmount, currency)} de réduction
        </p>
      ) : null}
      {labels.map((label) => (
        <p key={label} className="text-zinc-500">
          {label}
        </p>
      ))}
    </div>
  );
}
