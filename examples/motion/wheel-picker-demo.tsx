"use client";

import { AlarmClockIcon } from "lucide-react";
import { useState } from "react";

import { WheelPicker } from "@/registry/motion/wheel-picker";

const hours = Array.from({ length: 12 }, (_, index) => String(index + 1));
const minutes = Array.from({ length: 12 }, (_, index) =>
  String(index * 5).padStart(2, "0")
);

const sleepLength = (hour: string, minute: string, period: string) => {
  const wake =
    ((Number(hour) % 12) + (period === "PM" ? 12 : 0)) * 60 + Number(minute);
  const bedtime = 23 * 60;
  const total = (wake - bedtime + 24 * 60) % (24 * 60);
  return `${Math.floor(total / 60)}h ${String(total % 60).padStart(2, "0")}m`;
};

export const WheelPickerDemo = () => {
  const [hour, setHour] = useState("7");
  const [minute, setMinute] = useState("30");
  const [period, setPeriod] = useState("AM");

  return (
    <div className="border-border/60 bg-muted/50 w-64 rounded-[14px] border p-[3px] dark:bg-card">
      <div className="flex items-center gap-2 px-3 py-2">
        <AlarmClockIcon className="text-muted-foreground size-4" />
        <p className="text-sm font-medium">Wake up</p>
        <span className="text-foreground ml-auto text-sm font-medium tabular-nums">
          {hour}:{minute} {period}
        </span>
      </div>
      <div className="bg-card rounded-[10px] px-2 py-1 shadow-[0_1px_2px_rgb(0_0_0/0.06)] dark:bg-background dark:shadow-none">
        <div className="relative flex w-full items-stretch [&_[data-slot=wheel-picker-highlight]]:hidden dark:[&_[data-slot=wheel-picker]]:[--wheel-picker-surface:var(--color-background)]">
          <div
            aria-hidden="true"
            className="bg-muted pointer-events-none absolute inset-x-0 top-1/2 h-[34px] -translate-y-1/2 rounded-lg dark:bg-white/[0.06]"
          />
          <WheelPicker
            aria-label="Hour"
            className="flex-1"
            itemHeight={34}
            options={hours}
            value={hour}
            onValueChange={setHour}
          />
          <WheelPicker
            aria-label="Minute"
            className="flex-1"
            itemHeight={34}
            options={minutes}
            value={minute}
            onValueChange={setMinute}
          />
          <WheelPicker
            aria-label="AM or PM"
            className="flex-1"
            itemHeight={34}
            options={["AM", "PM"]}
            value={period}
            onValueChange={setPeriod}
          />
        </div>
      </div>
      <p className="text-muted-foreground flex justify-between px-3 py-2 text-xs">
        Bedtime 11:00 PM
        <span>
          Sleep{" "}
          <span className="text-foreground font-medium tabular-nums">
            {sleepLength(hour, minute, period)}
          </span>
        </span>
      </p>
    </div>
  );
};
