type CardBrandMarkProps = {
  brand: "visa" | "mastercard";
};

export function CardBrandMark({ brand }: CardBrandMarkProps) {
  if (brand === "visa") {
    return <span className="payment-card-mark payment-card-mark--visa">VISA</span>;
  }

  return (
    <span className="payment-card-mark payment-card-mark--mastercard" aria-hidden>
      <span className="payment-card-mark__mc payment-card-mark__mc--red" />
      <span className="payment-card-mark__mc payment-card-mark__mc--orange" />
    </span>
  );
}
