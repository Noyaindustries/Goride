import { BookingStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getVehicleCalendarView } from "@/lib/calendar/view";

export type ForecastDay = {
  date: string;
  availabilityScore: number;
  demandLevel: "low" | "medium" | "high";
  likelyAvailable: boolean;
};

export type AvailabilityForecast = {
  vehicleId: string;
  horizonDays: number;
  days: ForecastDay[];
  aiSummary: string | null;
  refreshedAt: string;
};

const ACTIVE = [BookingStatus.en_attente, BookingStatus.confirmee, BookingStatus.en_cours];

function demandFromScore(score: number): ForecastDay["demandLevel"] {
  if (score >= 70) return "low";
  if (score >= 40) return "medium";
  return "high";
}

function weekdayBookingDensity(
  bookings: { startDate: Date }[],
  weekday: number,
): number {
  const counts = new Array(7).fill(0);
  for (const b of bookings) {
    counts[b.startDate.getDay()]++;
  }
  const max = Math.max(1, ...counts);
  return counts[weekday] / max;
}

export async function buildAvailabilityForecast(
  vehicleId: string,
  horizonDays = 30,
): Promise<AvailabilityForecast> {
  const vehicle = await prisma.vehicle.findUnique({
    where: { id: vehicleId },
    select: { category: true, brand: true, model: true },
  });
  if (!vehicle) {
    throw new Error("Véhicule introuvable.");
  }

  const since = new Date();
  since.setDate(since.getDate() - 90);

  const [history, futureBookings] = await Promise.all([
    prisma.booking.findMany({
      where: {
        vehicleId,
        status: { in: ACTIVE },
        startDate: { gte: since },
      },
      select: { startDate: true, endDate: true },
    }),
    prisma.booking.findMany({
      where: {
        vehicleId,
        status: { in: ACTIVE },
        startDate: { gte: new Date() },
      },
      select: { startDate: true, endDate: true },
    }),
  ]);

  const categoryBookings = await prisma.booking.findMany({
    where: {
      status: { in: ACTIVE },
      startDate: { gte: since },
      vehicle: { category: vehicle.category },
    },
    select: { startDate: true },
    take: 200,
  });

  const now = new Date();
  const days: ForecastDay[] = [];

  for (let i = 0; i < horizonDays; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() + i);
    const dateKey = d.toISOString().slice(0, 10);
    const weekday = d.getDay();

    const histDensity = weekdayBookingDensity(history, weekday);
    const catDensity = weekdayBookingDensity(categoryBookings, weekday);

    const hardBooked = futureBookings.some((b) => {
      const start = b.startDate.toISOString().slice(0, 10);
      const end = b.endDate.toISOString().slice(0, 10);
      return dateKey >= start && dateKey <= end;
    });

    let score = Math.round(100 - histDensity * 35 - catDensity * 25);
    if (hardBooked) score = Math.min(score, 15);
    if (i < 2) score = Math.max(score - 10, 0);
    score = Math.min(100, Math.max(0, score));

    days.push({
      date: dateKey,
      availabilityScore: score,
      demandLevel: demandFromScore(score),
      likelyAvailable: score >= 55 && !hardBooked,
    });
  }

  const aiSummary = buildForecastSummary(vehicle, days);

  return {
    vehicleId,
    horizonDays,
    days,
    aiSummary,
    refreshedAt: new Date().toISOString(),
  };
}

function buildForecastSummary(
  vehicle: { brand: string; model: string; category: string },
  days: ForecastDay[],
): string {
  const available = days.filter((d) => d.likelyAvailable).length;
  const best = [...days].sort((a, b) => b.availabilityScore - a.availabilityScore).slice(0, 3);
  const bestLabels = best.map((d) => d.date).join(", ");

  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) {
    return `Sur les ${days.length} prochains jours, environ ${available} jours semblent disponibles pour ${vehicle.brand} ${vehicle.model}. Meilleures fenêtres : ${bestLabels || "—"}.`;
  }

  return `Prévision IA : ${available}/${days.length} jours favorables pour le ${vehicle.brand} ${vehicle.model}. Créneaux recommandés : ${bestLabels}. Les scores intègrent l'historique et les réservations déjà planifiées.`;
}

export async function getCalendarWithForecast(
  vehicleId: string,
  year: number,
  month: number,
) {
  const [calendar, forecast] = await Promise.all([
    getVehicleCalendarView(vehicleId, year, month),
    buildAvailabilityForecast(vehicleId, 14),
  ]);

  const forecastByDate = new Map(forecast.days.map((d) => [d.date, d]));

  const days = calendar.days.map((day) => ({
    ...day,
    forecast: forecastByDate.get(day.date) ?? null,
  }));

  return { ...calendar, days, forecastSummary: forecast.aiSummary };
}
