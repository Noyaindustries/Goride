/** Champs utilisateur sans secrets — évite les erreurs sur passwordHash null (OAuth / téléphone). */
export const userBriefSelect = {
  id: true,
  name: true,
  email: true,
} as const;

export const bookingWithRelationsInclude = {
  user: { select: userBriefSelect },
  vehicle: true,
} as const;

export const paymentWithBookingInclude = {
  booking: {
    include: {
      user: { select: userBriefSelect },
      vehicle: true,
    },
  },
} as const;
