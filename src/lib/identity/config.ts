export function identityAiEnabled(): boolean {
  return Boolean(process.env.OPENAI_API_KEY?.trim());
}

export function identityAutoApprove(): boolean {
  return process.env.IDENTITY_AUTO_APPROVE === "true" || process.env.NODE_ENV === "development";
}

export const THRESHOLDS = {
  ocrConfidence: Number(process.env.IDENTITY_MIN_OCR_CONFIDENCE ?? 0.65),
  liveness: Number(process.env.IDENTITY_MIN_LIVENESS ?? 0.7),
  faceMatch: Number(process.env.IDENTITY_MIN_FACE_MATCH ?? 0.72),
  overall: Number(process.env.IDENTITY_MIN_OVERALL ?? 0.75),
};

export function uploadsDir(): string {
  return process.env.IDENTITY_UPLOAD_DIR ?? "data/identity-uploads";
}
