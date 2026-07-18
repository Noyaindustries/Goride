export const CHECKIN_CONFIG = {
  contractVersion: "1.0",
  minInspectionPhotos: 4,
  maxInspectionPhotos: 20,
  maxInspectionVideos: 2,
  maxPhotoBytes: 8 * 1024 * 1024,
  maxVideoBytes: 50 * 1024 * 1024,
  keyValidityHoursAfterStart: 2,
} as const;

export function isCheckinEnabled(): boolean {
  const raw = process.env.CHECKIN_ENABLED;
  if (raw == null || raw === "") return true;
  return raw === "1" || raw.toLowerCase() === "true";
}

export function checkinUploadDir(): string {
  return process.env.CHECKIN_UPLOAD_DIR ?? "data/checkin-uploads";
}

export function siteUrl(): string {
  return process.env.SITE_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}
