import { AuthProvider } from "@prisma/client";

export const OAUTH_PROVIDERS: AuthProvider[] = [
  AuthProvider.google,
  AuthProvider.apple,
  AuthProvider.facebook,
  AuthProvider.microsoft,
];

export const PROFILE_LABELS: Record<string, string> = {
  personnel: "Personnel",
  professionnel: "Professionnel",
};
