import { normalizeDateTimeInput, parseDateTimeInput, toDateTimeInputValue } from "@/lib/format";

const DEFAULT_PICKUP_HOUR = 9;

export const MIN_HOUR = 7;
export const MAX_HOUR = 20;

export const MINUTE_OPTIONS = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55] as const;

export function defaultStartTimestamp(): number {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(DEFAULT_PICKUP_HOUR, 0, 0, 0);
  return date.getTime();
}

export function defaultEndTimestamp(startMs: number): number {
  const date = new Date(startMs);
  date.setDate(date.getDate() + 6);
  return date.getTime();
}

export function resolveInitialDateTime(value: string | undefined, fallback: number): string {
  if (!value) return toDateTimeInputValue(fallback);
  const normalized = normalizeDateTimeInput(value);
  const parsed = parseDateTimeInput(normalized);
  if (Number.isNaN(parsed)) return toDateTimeInputValue(fallback);
  return normalized;
}

export function toIsoFromInput(value: string): string {
  return new Date(parseDateTimeInput(value)).toISOString();
}

export function buildTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function splitTime(time: string): { hour: number; minute: number } {
  const [h, m] = time.split(":");
  return {
    hour: Number.parseInt(h ?? "9", 10),
    minute: Number.parseInt(m ?? "0", 10),
  };
}

export function normalizeTime(time: string): string {
  const { hour, minute } = splitTime(time);
  const snapped = MINUTE_OPTIONS.reduce((prev, cur) =>
    Math.abs(cur - minute) < Math.abs(prev - minute) ? cur : prev,
  );
  return buildTime(hour, snapped);
}

export function splitDateTime(value: string): { date: string; time: string } {
  if (!value?.includes("T")) {
    return { date: value?.slice(0, 10) ?? "", time: "09:00" };
  }
  const [date, timePart] = value.split("T");
  return { date, time: normalizeTime(timePart.slice(0, 5) || "09:00") };
}

export function combineDateTime(date: string, time: string): string {
  if (!date) return "";
  return `${date}T${normalizeTime(time)}`;
}

export function minDateFromDateTime(value: string): string {
  return splitDateTime(value).date;
}

export function isDateTimeAllowed(
  date: string,
  hour: number,
  minute: number,
  minDateTime?: string,
): boolean {
  if (!date || hour < MIN_HOUR || hour > MAX_HOUR) return false;
  if (!MINUTE_OPTIONS.includes(minute as (typeof MINUTE_OPTIONS)[number])) return false;
  if (!minDateTime) return true;
  const candidate = combineDateTime(date, buildTime(hour, minute));
  return parseDateTimeInput(candidate) > parseDateTimeInput(minDateTime);
}

export function availableHours(date: string, minDateTime?: string): number[] {
  const hours: number[] = [];
  for (let h = MIN_HOUR; h <= MAX_HOUR; h++) {
    if (MINUTE_OPTIONS.some((m) => isDateTimeAllowed(date, h, m, minDateTime))) {
      hours.push(h);
    }
  }
  return hours;
}

export function availableMinutes(
  date: string,
  hour: number,
  minDateTime?: string,
): number[] {
  return MINUTE_OPTIONS.filter((m) => isDateTimeAllowed(date, hour, m, minDateTime));
}

export function firstAllowedTime(date: string, minDateTime?: string): string {
  for (let h = MIN_HOUR; h <= MAX_HOUR; h++) {
    for (const m of MINUTE_OPTIONS) {
      if (isDateTimeAllowed(date, h, m, minDateTime)) {
        return buildTime(h, m);
      }
    }
  }
  return buildTime(DEFAULT_PICKUP_HOUR, 0);
}

export function coerceAllowedTime(
  date: string,
  time: string,
  minDateTime?: string,
): string {
  const { hour, minute } = splitTime(time);
  if (isDateTimeAllowed(date, hour, minute, minDateTime)) {
    return buildTime(hour, minute);
  }
  const minutes = availableMinutes(date, hour, minDateTime);
  if (minutes.length > 0) return buildTime(hour, minutes[0]);
  const hours = availableHours(date, minDateTime);
  if (hours.length > 0) {
    const m = availableMinutes(date, hours[0], minDateTime);
    return buildTime(hours[0], m[0] ?? 0);
  }
  return firstAllowedTime(date, minDateTime);
}

export function slotIndexRadians(index: number, total: number): number {
  if (total <= 0) return -Math.PI / 2;
  return (index / total) * 2 * Math.PI - Math.PI / 2;
}

export function hourHandRadians(hour: number, minute: number): number {
  const h = hour % 24;
  return ((h + minute / 60) / 12) * 2 * Math.PI - Math.PI / 2;
}

export function minuteHandRadians(minute: number): number {
  return (minute / 60) * 2 * Math.PI - Math.PI / 2;
}

export function polarToXY(cx: number, cy: number, radius: number, radians: number) {
  return {
    x: cx + radius * Math.cos(radians),
    y: cy + radius * Math.sin(radians),
  };
}

export function isValidDateRange(start: string, end: string): boolean {
  const startMs = parseDateTimeInput(start);
  const endMs = parseDateTimeInput(end);
  return !Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs > startMs;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function durationDaysFromRange(start: string, end: string): number {
  const startMs = parseDateTimeInput(start);
  const endMs = parseDateTimeInput(end);
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) return 7;
  return Math.max(1, Math.round((endMs - startMs) / MS_PER_DAY));
}

export function endDateTimeFromStartAndHours(start: string, hours: number): string {
  const startMs = parseDateTimeInput(start);
  if (Number.isNaN(startMs)) return start;
  const end = new Date(startMs + Math.max(1, hours) * 3_600_000);
  return toDateTimeInputValue(end.getTime());
}

export function endDateTimeFromStartAndDays(start: string, days: number): string {
  const startMs = parseDateTimeInput(start);
  if (Number.isNaN(startMs)) return start;
  const end = new Date(startMs);
  end.setDate(end.getDate() + Math.max(1, days));
  return toDateTimeInputValue(end.getTime());
}
