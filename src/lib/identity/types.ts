import type { DocumentType } from "@prisma/client";

export type OcrExtracted = {
  fullName?: string;
  documentNumber?: string;
  birthDate?: string;
  expiryDate?: string;
  issueDate?: string;
  nationality?: string;
  categories?: string[];
  rawText?: string;
};

export type CheckResult = {
  checkType: string;
  passed: boolean;
  score?: number;
  details?: Record<string, unknown>;
};

export type IdentityPipelineInput = {
  userId: string;
  userName: string;
  documentType: DocumentType;
  documentFrontBase64: string;
  documentBackBase64?: string;
  selfieBase64: string;
  address: {
    line: string;
    city: string;
    postalCode: string;
    country: string;
  };
};

export type IdentityPipelineResult = {
  ocr: OcrExtracted;
  ocrConfidence: number;
  licenseValid: boolean;
  documentValid: boolean;
  livenessScore: number;
  faceMatchScore: number;
  creditScore: number;
  creditScoreBand: "faible" | "moyen" | "bon" | "excellent";
  addressVerified: boolean;
  overallScore: number;
  checks: CheckResult[];
  autoApproved: boolean;
  rejectionReason?: string;
};
