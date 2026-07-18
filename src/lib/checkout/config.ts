export const CHECKOUT_CONFIG = {
  minReturnPhotos: 4,
  maxReturnPhotos: 20,
  maxReturnVideos: 2,
  maxPhotoBytes: 8 * 1024 * 1024,
  maxVideoBytes: 50 * 1024 * 1024,
  lateGraceMinutes: 30,
  fuelShortfallThresholdPercent: 5,
  fuelFeePerPercent: 2_500,
  includedKmPerDay: 200,
  excessKmFee: 150,
} as const;

export function isCheckoutEnabled(): boolean {
  const raw = process.env.CHECKOUT_ENABLED;
  if (raw == null || raw === "") return true;
  return raw === "1" || raw.toLowerCase() === "true";
}

export function checkoutUploadDir(): string {
  return process.env.CHECKOUT_UPLOAD_DIR ?? process.env.CHECKIN_UPLOAD_DIR ?? "data/checkout-uploads";
}

export function isCheckoutAiEnabled(): boolean {
  return Boolean(process.env.OPENAI_API_KEY?.trim());
}
