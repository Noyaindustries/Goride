/** Existence checks without loading passwordHash (legacy null in MongoDB). */
export const userExistsSelect = {
  id: true,
} as const;

/** Champs session / API publique (évite de charger passwordHash). */
export const sessionUserSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  phone: true,
  phoneVerified: true,
  emailVerified: true,
  profileType: true,
  activeProfileId: true,
  identityStatus: true,
  licenseVerified: true,
  twoFactorEnabled: true,
} as const;

export const loginUserSelect = {
  ...sessionUserSelect,
  passwordHash: true,
} as const;
