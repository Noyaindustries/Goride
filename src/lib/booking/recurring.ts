import type { RecurrenceFrequency } from "@prisma/client";

const MS_PER_DAY = 86_400_000;

function addMonths(date: Date, months: number): Date {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

function shiftByFrequency(date: Date, frequency: RecurrenceFrequency, step: number): Date {
  const d = new Date(date);
  if (frequency === "weekly") {
    d.setDate(d.getDate() + 7 * step);
  } else if (frequency === "biweekly") {
    d.setDate(d.getDate() + 14 * step);
  } else {
    return addMonths(d, step);
  }
  return d;
}

export function buildRecurringOccurrences(
  start: Date,
  end: Date,
  frequency: RecurrenceFrequency,
  count: number,
): { start: Date; end: Date }[] {
  const durationMs = end.getTime() - start.getTime();
  if (durationMs <= 0 || count < 1) return [];

  const slots: { start: Date; end: Date }[] = [];
  for (let i = 0; i < count; i++) {
    const slotStart = shiftByFrequency(start, frequency, i);
    const slotEnd = new Date(slotStart.getTime() + durationMs);
    slots.push({ start: slotStart, end: slotEnd });
  }
  return slots;
}

export function frequencyLabel(frequency: RecurrenceFrequency): string {
  const map: Record<RecurrenceFrequency, string> = {
    weekly: "Chaque semaine",
    biweekly: "Toutes les 2 semaines",
    monthly: "Chaque mois",
  };
  return map[frequency];
}
