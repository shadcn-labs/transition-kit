"use client";

import { motion, useMotionValueEvent, useSpring } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { RATES } from "@/registry/templates/architecture-studio/data";
import type {
  Block,
  ServiceId,
} from "@/registry/templates/architecture-studio/data";
import {
  FOCUS,
  Footer,
  GUTTER,
  HEADING,
  Header,
  TITLE,
} from "@/registry/templates/architecture-studio/layout";
import { Model } from "@/registry/templates/architecture-studio/model";
import { ServiceList } from "@/registry/templates/architecture-studio/service-list";

const SERVICE_IDS: ServiceId[] = [
  "houses",
  "renovation",
  "interiors",
  "planning",
];
const MONEY = new Intl.NumberFormat("en-IE", {
  currency: "EUR",
  maximumFractionDigits: 0,
  style: "currency",
});
const round = (value: number) => {
  const step = value > 100_000 ? 10_000 : 500;
  return Math.round(value / step) * step;
};

/** A plausible building of this size, in metres. */
const massing = (area: number, service: ServiceId): Block[] => {
  const upper = Math.max(area - 130, 0) * 0.55;
  const ground = area - upper;
  const width = Math.sqrt(ground * 0.72 * 1.9);
  const depth = width / 1.9;
  const wingWidth = width * 0.42;
  const wing: Block = {
    base: 0,
    depth: (ground * 0.28) / wingWidth,
    height: 3.1,
    isNew: service === "renovation",
    width: wingWidth,
    x: 0,
    y: depth,
  };
  const main: Block = { base: 0, depth, height: 3.1, width, x: 0, y: 0 };
  const top: Block = {
    base: 3.1,
    depth: depth * 0.9,
    height: 3,
    width: upper / (depth * 0.9),
    x: 0,
    y: 0,
  };
  return upper > 8 ? [main, top, wing] : [main, wing];
};

const POSE: Record<ServiceId, { rise: number; tilt: number }> = {
  houses: { rise: 1, tilt: 1 },
  interiors: { rise: 0.35, tilt: 0.32 },
  planning: { rise: 0, tilt: 0 },
  renovation: { rise: 1, tilt: 1 },
};

/** Pick a service and a size: the model, cost and schedule follow. */
const Estimate = () => {
  const [service, setService] = React.useState<ServiceId>("houses");
  const [area, setArea] = React.useState(160);
  const tilt = useSpring(1, { bounce: 0, duration: 900 });
  const rise = useSpring(1, { bounce: 0, duration: 900 });
  const [pose, setPose] = React.useState({ rise: 1, tilt: 1 });
  useMotionValueEvent(tilt, "change", (value) =>
    setPose({ rise: rise.get(), tilt: value })
  );
  useMotionValueEvent(rise, "change", (value) =>
    setPose({ rise: value, tilt: tilt.get() })
  );

  const { perMetre, phases } = RATES[service];
  const scale = 0.65 + area / 460;
  const weeks = phases.map((phase) => ({
    ...phase,
    weeks: Math.max(Math.round(phase.weeks * scale), 1),
  }));
  const total = weeks.reduce((sum, phase) => sum + phase.weeks, 0);
  const cost = Math.max(area * perMetre, 3500);

  const pick = (next: ServiceId) => {
    setService(next);
    tilt.set(POSE[next].tilt);
    rise.set(POSE[next].rise);
  };

  return (
    <section
      aria-labelledby="estimate"
      className={cn("pb-24 md:pb-36", GUTTER)}
    >
      <div className="grid border border-[#142019]/15 bg-[#f4f5f1] md:grid-cols-12">
        <div className="flex flex-col justify-between gap-10 p-5 md:col-span-5 md:p-8">
          <div className="flex flex-col gap-6">
            <h2 id="estimate" className={HEADING}>
              What would yours take?
            </h2>
            <div
              role="group"
              aria-label="Service"
              className="flex flex-wrap gap-2 text-sm font-medium"
            >
              {SERVICE_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={id === service}
                  onClick={() => pick(id)}
                  className={cn(
                    "aria-pressed:bg-foreground aria-pressed:text-background cursor-pointer rounded-full border border-[#142019]/25 px-3.5 py-1.5 transition-colors hover:border-[#142019]",
                    FOCUS
                  )}
                >
                  {RATES[id].label}
                </button>
              ))}
            </div>
            <label className="flex flex-col gap-3 pt-2">
              <span className="flex items-baseline justify-between text-sm">
                Size
                <span className="text-3xl font-medium tracking-[-0.04em] tabular-nums">
                  {area} m²
                </span>
              </span>
              <input
                type="range"
                min={40}
                max={360}
                step={5}
                value={area}
                onChange={(event) => setArea(event.currentTarget.valueAsNumber)}
                className={cn(
                  "h-1.5 w-full cursor-ew-resize rounded-full accent-[#cf4326]",
                  FOCUS
                )}
              />
            </label>
          </div>
          <div className="flex flex-col gap-6" aria-live="polite">
            <p>
              <span className="text-muted-foreground block text-sm">
                Roughly
              </span>
              <span className="text-4xl font-medium tracking-[-0.05em] tabular-nums md:text-5xl">
                {MONEY.format(round(cost * 0.9))} to{" "}
                {MONEY.format(round(cost * 1.15))}
              </span>
            </p>
            <div>
              <p className="flex justify-between pb-2 text-sm">
                <span className="text-muted-foreground">Start to finish</span>
                <span className="tabular-nums">
                  {total > 10
                    ? `${Math.round(total / 4.35)} months`
                    : `${total} weeks`}
                </span>
              </p>
              <div className="flex gap-0.5">
                {weeks.map((phase, index) => (
                  <motion.div
                    key={`${service}-${phase.label}`}
                    initial={{ opacity: 0, scaleX: 0 }}
                    animate={{ opacity: 1, scaleX: 1 }}
                    transition={{ delay: index * 0.09 }}
                    className="min-w-11 origin-left"
                    style={{ flexGrow: phase.weeks }}
                  >
                    <div
                      className="h-9"
                      style={{
                        background:
                          index === weeks.length - 1 ? "#cf4326" : "#142019",
                        opacity: 0.4 + index * 0.2,
                      }}
                    />
                    <p className="pt-1.5 text-xs">{phase.label}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="relative min-h-[22rem] overflow-hidden border-[#142019]/15 max-md:order-first max-md:border-b md:col-span-7 md:min-h-[42rem] md:border-l">
          <div
            aria-hidden
            className="absolute inset-0 [background-image:linear-gradient(#142019_1px,transparent_1px),linear-gradient(90deg,#142019_1px,transparent_1px)] bg-[size:2rem_2rem] opacity-[0.07]"
          />
          <div className="absolute inset-0 grid place-items-center">
            <Model
              blocks={massing(area, service)}
              trees={[{ height: 6.5, x: -5, y: 9 }]}
              span={32}
              aspect={0.78}
              tilt={pose.tilt}
              rise={pose.rise}
              person
              className="w-[96%]"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export const ArchitectureServices = () => (
  <>
    <Header current="services" />
    <main>
      <div className={cn("pt-14 pb-10 md:pt-20 md:pb-14", GUTTER)}>
        <h1 className={TITLE}>Services</h1>
      </div>
      <Estimate />
      <ServiceList />
    </main>
    <Footer
      action="Draw your rooms"
      page="contact"
      title="Have a plot, or an old house?"
    />
  </>
);
