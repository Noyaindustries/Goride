"use client";

import { useState } from "react";
import {
  availableHours,
  availableMinutes,
  buildTime,
  hourHandRadians,
  minuteHandRadians,
  polarToXY,
  slotIndexRadians,
  splitTime,
} from "@/lib/booking-datetime";

const SIZE = 300;
const CX = 150;
const CY = 150;
const LABEL_R = 112;

type ClockPhase = "hour" | "minute";

type AnalogClockPickerProps = {
  date: string;
  value: string;
  minDateTime?: string;
  onChange: (time: string) => void;
  labelledBy?: string;
};

export function AnalogClockPicker({
  date,
  value,
  minDateTime,
  onChange,
  labelledBy,
}: AnalogClockPickerProps) {
  const { hour, minute } = splitTime(value);
  const [phase, setPhase] = useState<ClockPhase>("hour");

  const hours = availableHours(date, minDateTime);
  const minutes = availableMinutes(date, hour, minDateTime);

  const hourHandEnd = polarToXY(CX, CY, LABEL_R - 30, hourHandRadians(hour, minute));
  const minuteHandEnd = polarToXY(CX, CY, LABEL_R - 10, minuteHandRadians(minute));

  function selectHour(nextHour: number) {
    const nextMinutes = availableMinutes(date, nextHour, minDateTime);
    const nextMinute = nextMinutes.includes(minute) ? minute : (nextMinutes[0] ?? 0);
    onChange(buildTime(nextHour, nextMinute));
    setPhase("minute");
  }

  function selectMinute(nextMinute: number) {
    onChange(buildTime(hour, nextMinute));
  }

  const items =
    phase === "hour"
      ? hours.map((h) => ({
          key: `h-${h}`,
          label: String(h),
          selected: h === hour,
          onPick: () => selectHour(h),
        }))
      : minutes.map((m) => ({
          key: `m-${m}`,
          label: String(m).padStart(2, "0"),
          selected: m === minute,
          onPick: () => selectMinute(m),
        }));

  const pointerEnd =
    phase === "minute"
      ? minuteHandEnd
      : polarToXY(
          CX,
          CY,
          LABEL_R - 18,
          slotIndexRadians(Math.max(0, hours.indexOf(hour)), Math.max(hours.length, 1)),
        );

  return (
    <div className="mx-auto flex w-full max-w-[300px] flex-col items-center gap-3 sm:max-w-none" role="group" aria-labelledby={labelledBy}>
      <div className="flex w-full rounded-full bg-zinc-100 p-1 text-xs font-medium">
        <button
          type="button"
          onClick={() => setPhase("hour")}
          className={`flex-1 rounded-full px-3 py-1.5 transition ${phase === "hour" ? "bg-white text-emerald-700 shadow-sm" : "text-zinc-600"}`}
        >
          Heure
        </button>
        <button
          type="button"
          onClick={() => setPhase("minute")}
          className={`flex-1 rounded-full px-3 py-1.5 transition ${phase === "minute" ? "bg-white text-emerald-700 shadow-sm" : "text-zinc-600"}`}
        >
          Minutes
        </button>
      </div>

      <div className="relative aspect-square w-full">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="h-full w-full select-none" aria-hidden={false}>
          <circle cx={CX} cy={CY} r={132} className="fill-white stroke-zinc-200" strokeWidth={2} />
          <circle cx={CX} cy={CY} r={124} className="fill-emerald-50/40" />
          <line x1={CX} y1={CY} x2={hourHandEnd.x} y2={hourHandEnd.y} className="stroke-emerald-800" strokeWidth={4} strokeLinecap="round" />
          <line x1={CX} y1={CY} x2={minuteHandEnd.x} y2={minuteHandEnd.y} className="stroke-emerald-500" strokeWidth={2.5} strokeLinecap="round" />
          <line x1={CX} y1={CY} x2={pointerEnd.x} y2={pointerEnd.y} className="stroke-emerald-300/80" strokeWidth={1.5} strokeLinecap="round" strokeDasharray="4 3" />
          <circle cx={CX} cy={CY} r={34} className="fill-white stroke-zinc-200" strokeWidth={1.5} />
          <text
            x={CX}
            y={CY + 6}
            textAnchor="middle"
            className="fill-zinc-800 font-semibold"
            style={{ fontSize: 20, fontVariantNumeric: "tabular-nums" }}
          >
            {buildTime(hour, minute)}
          </text>
        </svg>

        {items.map((item, index) => {
          const rad = slotIndexRadians(index, items.length);
          const pos = polarToXY(CX, CY, LABEL_R, rad);
          const left = (pos.x / SIZE) * 100;
          const top = (pos.y / SIZE) * 100;
          return (
            <button
              key={item.key}
              type="button"
              onClick={item.onPick}
              className={`absolute flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border text-sm font-semibold transition ${
                item.selected
                  ? "border-emerald-600 bg-emerald-600 text-white shadow-md"
                  : "border-zinc-200 bg-white text-zinc-700 hover:border-emerald-300 hover:bg-emerald-50"
              }`}
              style={{ left: `${left}%`, top: `${top}%` }}
              aria-pressed={item.selected}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

