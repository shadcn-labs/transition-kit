"use client";

import { motion, MotionConfig } from "motion/react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";
import { TrafficGlobe } from "@/registry/motion/traffic-globe";
import type { GlobeLocation } from "@/registry/motion/traffic-globe";

const CITIES: GlobeLocation[] = [
  { id: "lisbon", label: "Lisbon", lat: 38.7, lng: -9.1, value: 412 },
  { id: "toronto", label: "Toronto", lat: 43.7, lng: -79.4, value: 368 },
  { id: "pune", label: "Pune", lat: 18.5, lng: 73.9, value: 341 },
  { id: "warsaw", label: "Warsaw", lat: 52.2, lng: 21, value: 274 },
  { id: "sao-paulo", label: "São Paulo", lat: -23.6, lng: -46.6, value: 233 },
  { id: "nairobi", label: "Nairobi", lat: -1.3, lng: 36.8, value: 158 },
  { id: "osaka", label: "Osaka", lat: 34.7, lng: 135.5, value: 187 },
  { id: "denver", label: "Denver", lat: 39.7, lng: -105, value: 142 },
  { id: "melbourne", label: "Melbourne", lat: -37.8, lng: 145, value: 121 },
];

const SPRING = { bounce: 0.1, duration: 0.5, type: "spring" } as const;

export const TrafficGlobeDemo = () => {
  const [locations, setLocations] = useState(CITIES);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      const lucky = Math.floor(Math.random() * CITIES.length);
      setLocations((current) =>
        current.map((city, index) =>
          index === lucky
            ? { ...city, value: city.value + 1 + Math.floor(Math.random() * 9) }
            : city
        )
      );
    }, 1800);
    return () => clearInterval(timer);
  }, []);

  const total = locations.reduce((sum, { value }) => sum + value, 0);
  const top = locations.toSorted((a, b) => b.value - a.value).slice(0, 5);
  const peak = top[0]?.value ?? 1;

  return (
    <div className="@container w-full max-w-2xl">
      <div className="flex flex-col items-center gap-5 @min-[30rem]:flex-row @min-[30rem]:gap-6">
        <TrafficGlobe
          locations={locations}
          value={selected}
          onValueChange={setSelected}
          aria-label="Visitors today by city"
          className="max-w-60 @min-[30rem]:max-w-none @min-[30rem]:flex-1"
        />
        <div className="w-full shrink-0 @min-[30rem]:w-48">
          <p className="text-muted-foreground px-2 text-xs">Visitors today</p>
          <p className="mt-0.5 px-2 text-2xl font-medium tracking-tight tabular-nums">
            {total.toLocaleString("en-US")}
          </p>
          <MotionConfig reducedMotion="user" transition={SPRING}>
            <ul className="mt-3 flex flex-col gap-0.5">
              {top.map(({ id, label, value }) => (
                <motion.li key={id} layout="position">
                  <button
                    type="button"
                    aria-pressed={selected === id}
                    onClick={() => setSelected(selected === id ? null : id)}
                    className={cn(
                      "hover:bg-muted/60 focus-visible:ring-ring/50 w-full cursor-pointer rounded-lg px-2 py-1.5 text-left text-sm transition-colors outline-none focus-visible:ring-[3px]",
                      selected === id && "bg-muted hover:bg-muted"
                    )}
                  >
                    <span className="flex justify-between gap-3">
                      <span className="truncate">{label}</span>
                      <span className="text-muted-foreground tabular-nums">
                        {value}
                      </span>
                    </span>
                    <span className="bg-foreground/[0.07] mt-1.5 block h-1 overflow-hidden rounded-full">
                      <span
                        className="bg-chart-2 block h-full origin-left rounded-full transition-transform duration-500 motion-reduce:transition-none"
                        style={{ transform: `scaleX(${value / peak})` }}
                      />
                    </span>
                  </button>
                </motion.li>
              ))}
            </ul>
          </MotionConfig>
        </div>
      </div>
    </div>
  );
};
