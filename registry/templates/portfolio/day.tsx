"use client";

import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from "motion/react";
import * as React from "react";

import { DAY } from "@/registry/templates/portfolio/data";
import { Tide } from "@/registry/templates/portfolio/tide";

/** Height of the sea from 0 to 1. High water comes round every 12.4 hours. */
const seaAt = (hour: number) =>
  0.5 + 0.5 * Math.cos(((hour - 6) / 12.4) * 2 * Math.PI);

const CURVE = Array.from({ length: 97 }, (_, step) => {
  const hour = step / 4;
  return `${step ? "L" : "M"}${(hour / 24) * 1000} ${150 - seaAt(hour) * 105}`;
}).join(" ");

const formatHour = (hour: number) => {
  const minutes = Math.round((hour * 60) / 5) * 5;
  return `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
};

/** One day at the coast. Moving through the hours moves the tide and the light. */
export const Day = () => {
  const ref = React.useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const seen = useInView(ref, { amount: 0.4, once: true });
  const hour = useMotionValue(3);
  const [shown, setShown] = React.useState(3);
  useMotionValueEvent(hour, "change", setShown);

  const rise = useTransform(hour, (value) => seaAt(value) * 0.42);
  const night = useTransform(hour, [3.5, 6, 18.5, 21.5], [0.86, 0, 0, 0.86]);
  const gold = useTransform(
    hour,
    [4.5, 6, 8.5, 16, 19, 21],
    [0, 0.85, 0, 0, 0.95, 0]
  );
  const grade = useTransform(
    gold,
    (warm) =>
      `grayscale(${warm * 0.5}) sepia(${warm * 0.8}) saturate(${1 + warm}) hue-rotate(${warm * -16}deg)`
  );
  const now = DAY.findLast((entry) => entry.hour <= shown) ?? DAY[0];
  const x = (shown / 24) * 1000;

  React.useEffect(() => {
    if (!seen) {
      return;
    }
    if (reduced) {
      hour.set(6);
      return;
    }
    const controls = animate(hour, 6.5, { duration: 3, ease: "easeInOut" });
    return () => controls.stop();
  }, [hour, reduced, seen]);

  return (
    <section ref={ref} aria-label="A working day">
      <div className="relative h-[78svh] min-h-[30rem] overflow-hidden">
        <motion.div className="absolute inset-0" style={{ filter: grade }}>
          <img
            data-wet
            src="/images/motion/coast-white.webp"
            alt="A white town above an empty beach"
            crossOrigin="anonymous"
            className="absolute inset-0 size-full object-cover"
          />
          <Tide level={0.94} rise={rise} />
        </motion.div>
        <motion.div
          aria-hidden
          style={{ opacity: gold }}
          className="absolute inset-0 bg-linear-to-t from-transparent via-[#ff9a56]/45 to-[#ffcf9a]/25"
        />
        <motion.div
          aria-hidden
          style={{ opacity: night }}
          className="absolute inset-0 bg-[#0a1c3a] mix-blend-multiply"
        />
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 h-2/3 bg-linear-to-b from-black/45 to-transparent"
        />
        <div className="absolute inset-x-4 top-6 flex flex-col gap-3 text-white md:inset-x-6">
          <span className="text-[clamp(3.5rem,13vw,13rem)] leading-[0.85] font-medium tracking-[-0.06em] tabular-nums">
            {formatHour(shown)}
          </span>
          <p className="max-w-md text-xl leading-snug font-medium tracking-[-0.02em] md:text-3xl">
            {now.text}
          </p>
        </div>
      </div>
      <div className="focus-within:ring-ring/50 relative h-36 bg-[#042b45] text-white focus-within:ring-[3px] md:h-44">
        <svg
          viewBox="0 0 1000 180"
          preserveAspectRatio="none"
          aria-hidden
          className="absolute inset-0 size-full"
        >
          <path d={`${CURVE} L1000 180 L0 180 Z`} fill="#15697a" />
          <path
            d={CURVE}
            fill="none"
            stroke="white"
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1={x}
            x2={x}
            y1={0}
            y2={180}
            stroke="white"
            strokeOpacity={0.5}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <span
          aria-hidden
          className="absolute size-5 -translate-1/2 rounded-full bg-[#ffc07a] shadow-[0_0_0_5px_rgb(255_192_122/0.3)]"
          style={{
            left: `${(shown / 24) * 100}%`,
            top: `${((150 - seaAt(shown) * 105) / 180) * 100}%`,
          }}
        />
        <div
          aria-hidden
          className="absolute inset-x-4 bottom-2 flex justify-between text-xs tabular-nums md:inset-x-6"
        >
          <span>Drag through the day</span>
          <span>{seaAt(shown) > 0.5 ? "High water" : "Low water"}</span>
        </div>
        <input
          type="range"
          min={0}
          max={24}
          step={0.05}
          value={shown}
          onChange={(event) => {
            hour.stop();
            hour.set(event.currentTarget.valueAsNumber);
          }}
          aria-label="Hour of the day"
          aria-valuetext={`${formatHour(shown)}. ${now.text}`}
          className="absolute inset-0 size-full cursor-ew-resize opacity-0"
        />
      </div>
    </section>
  );
};
