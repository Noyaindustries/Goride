"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  MIN_HOUR,
  MAX_HOUR,
  MINUTE_OPTIONS,
  availableHours,
  availableMinutes,
  buildTime,
  splitTime,
} from "@/lib/booking-datetime";

const QUICK_SLOTS = [
  { label: "Matin", hour: 8, minute: 0 },
  { label: "9h", hour: 9, minute: 0 },
  { label: "Midi", hour: 12, minute: 0 },
  { label: "15h", hour: 15, minute: 0 },
  { label: "Soir", hour: 18, minute: 0 },
] as const;

const ITEM_HEIGHT = 44;
const VISIBLE_ROWS = 5;
const WHEEL_HEIGHT = ITEM_HEIGHT * VISIBLE_ROWS;
const WHEEL_PAD = ITEM_HEIGHT * Math.floor(VISIBLE_ROWS / 2);

const stepBtnClass =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-white text-lg font-semibold text-zinc-700 shadow-sm transition active:scale-95 active:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-35 max-[380px]:h-9 max-[380px]:w-9 max-[380px]:text-base";

type DepartureTimePickerProps = {
  date: string;
  value: string;
  onChange: (time: string) => void;
  disabled?: boolean;
  minDateTime?: string;
};

type TimeWheelColumnProps = {
  items: number[];
  value: number;
  onChange: (next: number) => void;
  suffix: string;
  ariaLabel: string;
};

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function stepInList(items: number[], current: number, delta: number): number | null {
  const index = items.indexOf(current);
  if (index < 0) return null;
  const nextIndex = index + delta;
  if (nextIndex < 0 || nextIndex >= items.length) return null;
  return items[nextIndex] ?? null;
}

type MobileTimeSteppersProps = {
  hour: number;
  minute: number;
  hours: number[];
  minutes: number[];
  onHourChange: (hour: number) => void;
  onMinuteChange: (minute: number) => void;
};

function MobileTimeSteppers({
  hour,
  minute,
  hours,
  minutes,
  onHourChange,
  onMinuteChange,
}: MobileTimeSteppersProps) {
  const prevHour = stepInList(hours, hour, -1);
  const nextHour = stepInList(hours, hour, 1);
  const prevMinute = stepInList(minutes, minute, -1);
  const nextMinute = stepInList(minutes, minute, 1);

  return (
    <div className="border-b border-zinc-100 bg-zinc-50/80 px-2 py-3 max-[380px]:px-2 sm:hidden">
      <p className="mb-2 text-center text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
        Ajuster l&apos;heure
      </p>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1 max-[380px]:gap-0.5">
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            className={stepBtnClass}
            aria-label="Diminuer l'heure"
            disabled={prevHour === null}
            onClick={() => prevHour !== null && onHourChange(prevHour)}
          >
            −
          </button>
          <div className="min-w-[3.25rem] text-center">
            <p className="text-[10px] font-medium uppercase text-zinc-400">Heure</p>
            <p className="text-xl font-bold tabular-nums text-zinc-900">{pad(hour)}</p>
          </div>
          <button
            type="button"
            className={stepBtnClass}
            aria-label="Augmenter l'heure"
            disabled={nextHour === null}
            onClick={() => nextHour !== null && onHourChange(nextHour)}
          >
            +
          </button>
        </div>

        <span className="pb-4 text-xl font-light text-emerald-500" aria-hidden>
          :
        </span>

        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            className={stepBtnClass}
            aria-label="Diminuer les minutes"
            disabled={prevMinute === null}
            onClick={() => prevMinute !== null && onMinuteChange(prevMinute)}
          >
            −
          </button>
          <div className="min-w-[3.25rem] text-center">
            <p className="text-[10px] font-medium uppercase text-zinc-400">Min</p>
            <p className="text-xl font-bold tabular-nums text-zinc-900">{pad(minute)}</p>
          </div>
          <button
            type="button"
            className={stepBtnClass}
            aria-label="Augmenter les minutes"
            disabled={nextMinute === null}
            onClick={() => nextMinute !== null && onMinuteChange(nextMinute)}
          >
            +
          </button>
        </div>
      </div>
    </div>
  );
}

function TimeWheelColumn({ items, value, onChange, suffix, ariaLabel }: TimeWheelColumnProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const scrollEndTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isProgrammaticScroll = useRef(false);
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const [focusedIndex, setFocusedIndex] = useState(() => Math.max(0, items.indexOf(value)));

  valueRef.current = value;
  onChangeRef.current = onChange;

  useEffect(() => {
    const index = items.indexOf(value);
    if (index >= 0) setFocusedIndex(index);
  }, [value, items]);

  const scrollToValue = useCallback(
    (target: number, smooth: boolean) => {
      const el = listRef.current;
      if (!el) return;
      const index = items.indexOf(target);
      if (index < 0) return;
      isProgrammaticScroll.current = true;
      el.scrollTo({ top: index * ITEM_HEIGHT, behavior: smooth ? "smooth" : "auto" });
      window.setTimeout(() => {
        isProgrammaticScroll.current = false;
      }, smooth ? 280 : 0);
    },
    [items],
  );

  useEffect(() => {
    scrollToValue(value, false);
  }, [value, items, scrollToValue]);

  const snapToNearest = useCallback(() => {
    const el = listRef.current;
    if (!el || items.length === 0) return;
    const index = Math.max(0, Math.min(items.length - 1, Math.round(el.scrollTop / ITEM_HEIGHT)));
    const next = items[index];
    if (next === undefined) return;
    setFocusedIndex(index);
    el.scrollTo({ top: index * ITEM_HEIGHT, behavior: "smooth" });
    if (next !== valueRef.current) onChangeRef.current(next);
  }, [items]);

  function handleScroll() {
    if (isProgrammaticScroll.current) return;
    const el = listRef.current;
    if (el) {
      const index = Math.max(0, Math.min(items.length - 1, Math.round(el.scrollTop / ITEM_HEIGHT)));
      setFocusedIndex(index);
    }
    if (scrollEndTimer.current) clearTimeout(scrollEndTimer.current);
    scrollEndTimer.current = setTimeout(snapToNearest, 100);
  }

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const onScrollEnd = () => snapToNearest();
    el.addEventListener("scrollend", onScrollEnd);
    return () => {
      el.removeEventListener("scrollend", onScrollEnd);
      if (scrollEndTimer.current) clearTimeout(scrollEndTimer.current);
    };
  }, [snapToNearest]);

  return (
    <div className="relative min-w-0 flex-1">
      <div
        className="pointer-events-none absolute inset-x-1 top-1/2 z-10 h-11 -translate-y-1/2 rounded-xl border border-emerald-200/90 bg-emerald-50/50 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.6)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-b from-white from-15% via-transparent via-50% to-white to-85%"
        aria-hidden
      />
      <div
        ref={listRef}
        onScroll={handleScroll}
        className="overflow-y-auto overscroll-y-contain [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{
          height: WHEEL_HEIGHT,
          scrollSnapType: "y mandatory",
          WebkitOverflowScrolling: "touch",
        }}
        role="listbox"
        aria-label={ariaLabel}
        aria-activedescendant={`wheel-${suffix}-${value}`}
      >
        <div style={{ height: WHEEL_PAD }} aria-hidden />
        {items.map((item, index) => {
          const active = index === focusedIndex;
          const distance = Math.abs(index - focusedIndex);
          const scale = active ? 1.1 : Math.max(0.82, 1 - distance * 0.12);
          const opacity = active ? 1 : Math.max(0.25, 0.7 - distance * 0.22);
          return (
            <button
              key={item}
              id={`wheel-${suffix}-${item}`}
              type="button"
              role="option"
              aria-selected={item === value}
              onClick={() => {
                onChange(item);
                scrollToValue(item, true);
              }}
              className="flex w-full items-center justify-center transition-[transform,opacity] duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2"
              style={{
                height: ITEM_HEIGHT,
                scrollSnapAlign: "center",
                transform: `scale(${scale})`,
                opacity,
              }}
            >
              <span
                className={`tabular-nums tracking-tight ${
                  active ? "text-2xl font-bold text-zinc-900" : "text-lg font-medium text-zinc-500"
                }`}
              >
                {pad(item)}
              </span>
            </button>
          );
        })}
        <div style={{ height: WHEEL_PAD }} aria-hidden />
      </div>
    </div>
  );
}

export function DepartureTimePicker({
  date,
  value,
  onChange,
  disabled = false,
  minDateTime,
}: DepartureTimePickerProps) {
  const { hour, minute } = splitTime(value);
  const hours = date && !disabled ? availableHours(date, minDateTime) : [];
  const minutes = date && !disabled ? availableMinutes(date, hour, minDateTime) : [];
  const noSlots = Boolean(date) && !disabled && hours.length === 0;
  const visibleMinutes = MINUTE_OPTIONS.filter((m) => minutes.includes(m));

  useEffect(() => {
    if (minutes.length > 0 && !minutes.includes(minute)) {
      onChange(buildTime(hour, minutes[0] ?? 0));
    }
  }, [minutes, minute, hour, onChange]);

  function pickHour(nextHour: number) {
    const allowedMinutes = availableMinutes(date, nextHour, minDateTime);
    const nextMinute = allowedMinutes.includes(minute) ? minute : (allowedMinutes[0] ?? 0);
    onChange(buildTime(nextHour, nextMinute));
  }

  function pickMinute(nextMinute: number) {
    onChange(buildTime(hour, nextMinute));
  }

  if (disabled || !date) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-200 bg-zinc-50 px-6 py-10 text-center">
        <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 text-zinc-400">
          <i className="fas fa-calendar-day" aria-hidden />
        </span>
        <p className="text-sm font-medium text-zinc-600">Date requise</p>
        <p className="mt-1 text-xs text-zinc-400">Choisissez d&apos;abord une date de départ.</p>
      </div>
    );
  }

  if (noSlots) {
    return (
      <div className="rounded-2xl border border-red-100 bg-red-50 px-5 py-4 text-sm text-red-700">
        Aucun créneau disponible pour cette date. Choisissez une autre date.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm ring-1 ring-zinc-100">
      <div className="border-b border-zinc-100 bg-gradient-to-b from-zinc-50/80 to-white px-4 py-3 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
          Heure de départ
        </p>
        <p
          className="mt-1 text-3xl font-bold tabular-nums tracking-tight text-zinc-900"
          role="status"
          aria-live="polite"
        >
          {pad(hour)}
          <span className="mx-1 font-light text-emerald-500">:</span>
          {pad(minute)}
        </p>
      </div>

      <MobileTimeSteppers
        hour={hour}
        minute={minute}
        hours={hours}
        minutes={visibleMinutes}
        onHourChange={pickHour}
        onMinuteChange={pickMinute}
      />

      <div className="relative hidden items-stretch justify-center px-2 py-4 sm:flex">
        <p className="pointer-events-none absolute left-4 top-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
          Heures
        </p>
        <p className="pointer-events-none absolute right-4 top-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
          Minutes
        </p>

        <TimeWheelColumn
          items={hours}
          value={hour}
          onChange={pickHour}
          suffix="hour"
          ariaLabel="Roue des heures"
        />

        <div
          className="flex shrink-0 items-center justify-center px-1 pb-1 text-2xl font-light text-emerald-500"
          style={{ height: WHEEL_HEIGHT }}
          aria-hidden
        >
          :
        </div>

        <TimeWheelColumn
          items={visibleMinutes}
          value={minute}
          onChange={pickMinute}
          suffix="minute"
          ariaLabel="Roue des minutes"
        />
      </div>

      <div className="border-t border-zinc-100 bg-zinc-50/70 px-3 py-3">
        <p className="mb-2 text-center text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
          Créneaux suggérés
        </p>
        <div className="flex justify-center gap-2 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {QUICK_SLOTS.map((slot) => {
            const allowed = availableMinutes(date, slot.hour, minDateTime).includes(slot.minute);
            const selected = hour === slot.hour && minute === slot.minute;
            return (
              <button
                key={slot.label}
                type="button"
                disabled={!allowed}
                onClick={() => onChange(buildTime(slot.hour, slot.minute))}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold tabular-nums transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  selected
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : allowed
                      ? "border-zinc-200 bg-white text-zinc-600 hover:border-emerald-200"
                      : "cursor-not-allowed border-zinc-100 text-zinc-300"
                }`}
              >
                {slot.label}
              </button>
            );
          })}
        </div>
      </div>

      <p className="border-t border-zinc-100 px-4 py-2 text-center text-[11px] text-zinc-400">
        {pad(MIN_HOUR)}h00 – {pad(MAX_HOUR)}h00 · pas de 5 min
        <span className="hidden sm:inline"> · faites tourner les roues</span>
        <span className="sm:hidden"> · boutons + / −</span>
      </p>
    </div>
  );
}
