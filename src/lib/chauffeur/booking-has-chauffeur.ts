import type { AdditionalServiceSelection } from "@/lib/additional-services/types";

export function bookingHasChauffeurService(services: unknown): boolean {
  if (!Array.isArray(services)) return false;
  return services.some((item) => {
    if (typeof item === "string") return item === "professional_chauffeur";
    if (typeof item === "object" && item !== null && "id" in item) {
      return (item as AdditionalServiceSelection).id === "professional_chauffeur";
    }
    return false;
  });
}
