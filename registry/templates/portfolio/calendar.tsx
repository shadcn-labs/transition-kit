"use client";

import { ArrowUpRightIcon } from "lucide-react";
import { motion } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { PERSON } from "@/registry/templates/portfolio/data";
import { FOCUS } from "@/registry/templates/portfolio/layout";

const DAY_MS = 86_400_000;
const LUNAR_DAYS = 29.53;
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);

interface Morning {
  date: Date;
  /** From new (0) through full (0.5) back to new (1). */
  moon: number;
  low: string;
  /** How far the sea goes out, 0 to 1. Greatest at new and full moon. */
  range: number;
  open: boolean;
}

/** Works out the coming mornings from the moon. Close, not for navigation: use a tide service for real times. */
const comingMornings = (count: number): Morning[] => {
  const start = new Date();
  start.setHours(8, 0, 0, 0);
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index + 1);
    const days = (date.getTime() - NEW_MOON) / DAY_MS;
    const moon = (days % LUNAR_DAYS) / LUNAR_DAYS;
    const minutes = Math.round(270 + ((moon * 2) % 1) * 450);
    return {
      date,
      low: `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`,
      moon,
      open: date.getDay() !== 0 && date.getDate() % 4 !== 1,
      range: 0.5 + 0.5 * Math.cos(moon * 4 * Math.PI),
    };
  });
};

const Moon = ({ phase }: { phase: number }) => {
  const waning = phase > 0.5;
  const bulge = Math.cos((waning ? 1 - phase : phase) * 2 * Math.PI);
  return (
    <svg
      viewBox="-11 -11 22 22"
      aria-hidden
      className="size-8 md:size-10"
      style={{ transform: waning ? "scaleX(-1)" : undefined }}
    >
      <circle r={10} fill="#1d3442" />
      <path
        d={`M0 -10 A10 10 0 0 1 0 10 A${Math.abs(bulge) * 10} 10 0 0 ${bulge > 0 ? 0 : 1} 0 -10`}
        fill="#f4ecd8"
      />
    </svg>
  );
};

const LONG = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  weekday: "long",
});
const WEEKDAY = new Intl.DateTimeFormat("en-GB", { weekday: "short" });
const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});

/** The next two weeks of low water. Picking an open morning starts the email. */
export const TideCalendar = () => {
  const [mornings, setMornings] = React.useState<Morning[]>([]);
  const [picked, setPicked] = React.useState<number | null>(null);
  const title = React.useId();

  React.useEffect(() => setMornings(comingMornings(14)), []);

  const morning = picked === null ? undefined : mornings[picked];
  const subject = morning
    ? `${LONG.format(morning.date)}, low water ${morning.low}`
    : "";

  return (
    <section aria-labelledby={title}>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 pb-5">
        <h2
          id={title}
          className="max-w-xl text-2xl leading-[1.05] font-medium tracking-[-0.035em] text-balance md:text-4xl"
        >
          Or pick a morning. I shoot when the sea is out.
        </h2>
        <div className="flex h-10 items-center text-sm">
          {morning ? (
            <a
              href={`mailto:${PERSON.email}?subject=${encodeURIComponent(subject)}`}
              className={cn(
                "bg-foreground text-background inline-flex h-10 items-center gap-1.5 rounded-full px-4 font-medium transition-opacity hover:opacity-85",
                FOCUS
              )}
            >
              Ask for {DATE.format(morning.date)}
              <ArrowUpRightIcon aria-hidden className="size-4" />
            </a>
          ) : (
            <span className="text-muted-foreground">
              Moon, date and time of low water
            </span>
          )}
        </div>
      </div>
      <ul className="grid min-h-[34rem] grid-cols-2 gap-1.5 sm:grid-cols-4 md:min-h-[23.5rem] md:grid-cols-7">
        {mornings.map(({ date, low, moon, open, range }, index) => (
          <li key={date.getTime()}>
            <motion.button
              type="button"
              disabled={!open}
              aria-pressed={picked === index}
              aria-label={`${LONG.format(date)}, low water ${low}${open ? "" : ", taken"}`}
              onClick={() => setPicked(picked === index ? null : index)}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.035 }}
              className={cn(
                "group bg-muted relative flex h-32 w-full cursor-pointer flex-col justify-between overflow-hidden rounded-lg p-3 text-left text-sm disabled:cursor-not-allowed md:h-[11.4rem]",
                FOCUS
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "absolute inset-x-0 bottom-0 bg-[#1c7c8c] transition-[height] duration-700 ease-out",
                  open
                    ? "opacity-25 group-hover:opacity-45 group-aria-pressed:h-full! group-aria-pressed:opacity-100"
                    : "opacity-10"
                )}
                style={{ height: `${62 - range * 40}%` }}
              />
              <span
                className={cn(
                  "relative flex items-start justify-between transition-colors group-aria-pressed:text-white",
                  !open && "opacity-40"
                )}
              >
                <span>
                  {WEEKDAY.format(date)}
                  <span className="block font-medium">{DATE.format(date)}</span>
                </span>
                <Moon phase={moon} />
              </span>
              <span
                className={cn(
                  "relative text-xl font-medium tracking-[-0.03em] tabular-nums transition-colors group-aria-pressed:text-white md:text-2xl",
                  !open &&
                    "text-muted-foreground text-sm tracking-normal md:text-sm"
                )}
              >
                {open ? low : "Taken"}
              </span>
            </motion.button>
          </li>
        ))}
      </ul>
    </section>
  );
};
