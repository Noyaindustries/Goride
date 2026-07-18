import { ChauffeurMissionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ensureChauffeurProfile } from "@/lib/chauffeur/profile";
import { listChauffeurMissions, missionInclude, mapMission } from "@/lib/chauffeur/missions";
import type { ChauffeurDashboardPayload, ChauffeurEarningsPayload } from "@/lib/chauffeur/types";

export async function fetchChauffeurDashboard(
  chauffeurId: string,
): Promise<ChauffeurDashboardPayload> {
  const [user, profile] = await Promise.all([
    prisma.user.findUniqueOrThrow({
      where: { id: chauffeurId },
      select: { name: true },
    }),
    ensureChauffeurProfile(chauffeurId),
  ]);

  const missions = await listChauffeurMissions(chauffeurId);
  const now = new Date();
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const todayMissions = missions.filter((m) => {
    const d = new Date(m.scheduledStart);
    return d >= startOfDay && d < new Date(startOfDay.getTime() + 86400000);
  }).length;

  const completed = missions.filter((m) => m.status === "terminee");
  const weekEarnings = completed
    .filter((m) => new Date(m.scheduledEnd) >= startOfWeek)
    .reduce((s, m) => s + m.earnings, 0);
  const monthEarnings = completed
    .filter((m) => new Date(m.scheduledEnd) >= startOfMonth)
    .reduce((s, m) => s + m.earnings, 0);

  const active =
    missions.find(
      (m) => m.status === "en_route" || m.status === "en_service" || m.status === "assigned",
    ) ?? null;

  const upcoming = missions
    .filter(
      (m) =>
        m.status !== "terminee" &&
        m.status !== "annulee" &&
        new Date(m.scheduledStart) >= now &&
        m.id !== active?.id,
    )
    .slice(0, 6);

  const recent = missions
    .filter((m) => m.status === "terminee" || m.status === "annulee")
    .sort((a, b) => new Date(b.scheduledEnd).getTime() - new Date(a.scheduledEnd).getTime())
    .slice(0, 5);

  const totalDone = completed.length;
  const totalAll = missions.filter((m) => m.status !== "annulee").length;
  const completionRate = totalAll > 0 ? Math.round((totalDone / totalAll) * 100) : 100;

  return {
    profile: {
      name: user.name,
      onlineStatus: profile.onlineStatus,
      rating: profile.rating,
      totalMissions: profile.totalMissions,
      totalEarnings: profile.totalEarnings,
      yearsExperience: profile.yearsExperience,
      verified: Boolean(profile.verifiedAt),
    },
    stats: {
      todayMissions,
      weekEarnings,
      monthEarnings,
      completionRate,
      activeMissionId: active?.id ?? null,
    },
    upcoming,
    active,
    recent,
  };
}

export async function fetchChauffeurEarnings(
  chauffeurId: string,
): Promise<ChauffeurEarningsPayload> {
  const profile = await ensureChauffeurProfile(chauffeurId);
  const missions = await prisma.chauffeurMission.findMany({
    where: { chauffeurId, status: ChauffeurMissionStatus.terminee },
    orderBy: { completedAt: "desc" },
    take: 120,
  });

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEarnings = missions
    .filter((m) => m.completedAt && m.completedAt >= startOfMonth)
    .reduce((s, m) => s + m.earnings, 0);

  const pending = await prisma.chauffeurMission.aggregate({
    where: {
      chauffeurId,
      status: { in: [ChauffeurMissionStatus.en_service, ChauffeurMissionStatus.en_route] },
    },
    _sum: { earnings: true },
  });

  const byMonthMap = new Map<string, { amount: number; missions: number }>();
  for (const m of missions) {
    if (!m.completedAt) continue;
    const key = `${m.completedAt.getFullYear()}-${String(m.completedAt.getMonth() + 1).padStart(2, "0")}`;
    const cur = byMonthMap.get(key) ?? { amount: 0, missions: 0 };
    cur.amount += m.earnings;
    cur.missions += 1;
    byMonthMap.set(key, cur);
  }

  const byMonth = [...byMonthMap.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 6)
    .map(([month, v]) => ({ month, ...v }));

  const recentPayouts = missions.slice(0, 8).map((m) => ({
    id: m.id,
    label: `Mission ${m.clientName ?? "client"}`,
    amount: m.earnings,
    date: (m.completedAt ?? m.updatedAt).toISOString(),
  }));

  return {
    totalEarnings: profile.totalEarnings,
    monthEarnings,
    pendingPayout: pending._sum.earnings ?? 0,
    completedMissions: profile.totalMissions,
    byMonth,
    recentPayouts,
  };
}

/** Synchronise les missions démo pour un chauffeur à partir des réservations avec option chauffeur. */
export async function syncDemoMissionsForChauffeur(chauffeurId: string): Promise<number> {
  const existing = await prisma.chauffeurMission.count({ where: { chauffeurId } });
  if (existing > 0) return 0;

  const { assignMissionFromBooking } = await import("@/lib/chauffeur/missions");
  const { bookingHasChauffeurService } = await import("@/lib/chauffeur/booking-has-chauffeur");

  const bookings = await prisma.booking.findMany({
    where: {
      status: { in: ["confirmee", "en_cours", "terminee"] },
    },
    orderBy: { startDate: "desc" },
    take: 20,
  });

  let created = 0;
  for (const b of bookings) {
    if (!bookingHasChauffeurService(b.selectedAdditionalServices)) continue;
    const hasMission = await prisma.chauffeurMission.findUnique({
      where: { bookingId: b.id },
    });
    if (hasMission) continue;
    await assignMissionFromBooking(chauffeurId, b.id);
    created += 1;
    if (created >= 5) break;
  }
  return created;
}

export async function fetchChauffeurMissionsList(chauffeurId: string) {
  await syncDemoMissionsForChauffeur(chauffeurId);
  return listChauffeurMissions(chauffeurId);
}
