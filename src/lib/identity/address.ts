export type AddressInput = {
  line: string;
  city: string;
  postalCode: string;
  country: string;
};

export function runAddressVerification(address: AddressInput): {
  verified: boolean;
  score: number;
  details: Record<string, unknown>;
} {
  const line = address.line.trim();
  const city = address.city.trim();
  const postal = address.postalCode.trim();
  const country = address.country.trim();

  const valid =
    line.length >= 5 &&
    city.length >= 2 &&
    postal.length >= 2 &&
    country.length >= 2;

  if (process.env.ADDRESS_VERIFY_API_URL) {
    console.info("[identity/address] API externe non branchée, validation locale.");
  }

  return {
    verified: valid,
    score: valid ? 0.92 : 0.2,
    details: { line, city, postalCode: postal, country, method: valid ? "local_rules" : "failed" },
  };
}
