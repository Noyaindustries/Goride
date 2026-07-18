import { PROFILE_LABELS } from "@/lib/auth/constants";

export type UserProfileItem = {
  id: string;
  type: string;
  label: string;
  companyName: string | null;
  isDefault: boolean;
};

export const PROFILE_TYPE_META: Record<
  string,
  { label: string; icon: string; desc: string; tone: "gold" | "violet" | "slate" }
> = {
  personnel: {
    label: PROFILE_LABELS.personnel,
    icon: "fa-user",
    desc: "Locations personnelles, facturation à votre nom.",
    tone: "gold",
  },
  professionnel: {
    label: PROFILE_LABELS.professionnel,
    icon: "fa-briefcase",
    desc: "Flotte entreprise, facturation société et réservations pro.",
    tone: "violet",
  },
};

export async function fetchUserProfiles(): Promise<UserProfileItem[]> {
  const res = await fetch("/api/auth/profiles");
  if (!res.ok) return [];
  return (await res.json()) as UserProfileItem[];
}

export function profileStats(profiles: UserProfileItem[]) {
  const active = profiles.find((p) => p.isDefault);
  const personal = profiles.filter((p) => p.type === "personnel").length;
  const pro = profiles.filter((p) => p.type === "professionnel").length;
  return {
    total: profiles.length,
    personal,
    pro,
    active,
  };
}
