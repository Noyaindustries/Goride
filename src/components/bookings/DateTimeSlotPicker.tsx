"use client";

import {
  availableHours,
  coerceAllowedTime,
  combineDateTime,
  firstAllowedTime,
  splitDateTime,
} from "@/lib/booking-datetime";
import { AnalogClockPicker } from "@/components/bookings/AnalogClockPicker";

const inputClass =
  "w-full min-w-0 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";

type DateTimeSlotPickerProps = {
  idPrefix: string;
  label: string;
  hint: string;
  value: string;
  minDateTime?: string;
  onChange: (value: string) => void;
};

export function DateTimeSlotPicker({
  idPrefix,
  label,
  hint,
  value,
  minDateTime,
  onChange,
}: DateTimeSlotPickerProps) {
  const { date, time } = splitDateTime(value);
  const minDate = minDateTime ? splitDateTime(minDateTime).date : undefined;
  const activeTime = date ? coerceAllowedTime(date, time, minDateTime) : time;
  const hasSlots = date ? availableHours(date, minDateTime).length > 0 : false;

  function updateDate(nextDate: string) {
    const nextTime = firstAllowedTime(nextDate, minDateTime);
    onChange(combineDateTime(nextDate, nextTime));
  }

  function updateTime(nextTime: string) {
    if (!date) return;
    onChange(combineDateTime(date, coerceAllowedTime(date, nextTime, minDateTime)));
  }

  return (
    <fieldset className="flex flex-col gap-3 rounded-xl border border-zinc-100 bg-zinc-50/80 p-4">
      <legend className="sr-only">{label}</legend>
      <div>
        <p className="text-sm font-semibold text-zinc-800">{label}</p>
        <p className="text-xs text-zinc-500">{hint}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] sm:items-start">
        <label htmlFor={`${idPrefix}-date`} className="flex flex-col gap-1.5">
          <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-600">
            <i className="fas fa-calendar text-emerald-600" aria-hidden />
            Date
          </span>
          <input
            id={`${idPrefix}-date`}
            type="date"
            value={date}
            min={minDate}
            onChange={(e) => updateDate(e.target.value)}
            className={inputClass}
          />
        </label>

        <div>
          <p
            id={`${idPrefix}-time-label`}
            className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-zinc-600"
          >
            <i className="fas fa-clock text-emerald-600" aria-hidden />
            Heure
          </p>
          {date ? (
            <AnalogClockPicker
              date={date}
              value={activeTime}
              minDateTime={minDateTime}
              onChange={updateTime}
              labelledBy={`${idPrefix}-time-label`}
            />
          ) : (
            <p className="mt-2 text-xs text-zinc-500">Choisissez d&apos;abord une date.</p>
          )}
          {date && !hasSlots ? (
            <p className="mt-2 text-xs text-red-600">Aucun créneau disponible pour cette date.</p>
          ) : null}
        </div>
      </div>
    </fieldset>
  );
}
