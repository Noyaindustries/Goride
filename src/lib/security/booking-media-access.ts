import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isObjectId } from "@/lib/security/object-id";

/** Premier segment du chemin relatif d’upload (`{bookingId}/…`). */
export function bookingIdFromUploadRelative(relative: string): string | null {
  const segment = relative.replace(/\\/g, "/").split("/").filter(Boolean)[0];
  if (!segment || !isObjectId(segment)) return null;
  return segment;
}

export async function userCanAccessBookingMedia(
  userId: string,
  role: UserRole,
  bookingId: string,
): Promise<boolean> {
  if (role === UserRole.admin) return true;

  const booking = await prisma.booking.findFirst({
    where: { id: bookingId, userId },
    select: { id: true },
  });
  return !!booking;
}
