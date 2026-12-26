"use client";

import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { FACTS, TEAM } from "@/registry/templates/architecture-studio/data";
import {
  EASE,
  FOCUS,
  Footer,
  GUTTER,
  HEADING,
  Header,
  TITLE,
} from "@/registry/templates/architecture-studio/layout";
import { SunStudy } from "@/registry/templates/architecture-studio/sun";

/** Seats around the table, seen from above, in percent. */
const SEATS = [
  { left: 24, top: 12 },
  { left: 50, top: 12 },
  { left: 76, top: 12 },
  { left: 24, top: 88 },
  { left: 50, top: 88 },
  { left: 76, top: 88 },
];

/** The team at their table, seen from above. Pointing at someone lights their place. */
const Table = () => {
  const [seated, setSeated] = React.useState(0);
  const person = TEAM[seated];
  const seat = SEATS[seated];

  return (
    <section aria-labelledby="table" className={cn("pb-10", GUTTER)}>
      <h2 id="table" className={cn("max-w-2xl pb-8 md:pb-12", HEADING)}>
        One table, so nobody designs alone.
      </h2>
      <div className="relative h-[30rem] overflow-hidden bg-[#142019] text-[#e9ebe6] md:h-[40rem]">
        <motion.div
          aria-hidden
          className="absolute size-[46rem] -translate-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(255_214_150/0.42),transparent)]"
          initial={false}
          animate={{
            left: `${seat.left}%`,
            top: `${seat.top < 50 ? 34 : 66}%`,
          }}
          transition={{ duration: 0.7, ease: EASE }}
        />
        <div className="absolute inset-x-[7%] inset-y-[25%] rounded-md bg-[#c9a77c] [background-image:repeating-linear-gradient(0deg,transparent_0_46px,rgb(20_32_25/0.18)_46px_47px)] shadow-[0_30px_60px_-10px_rgb(0_0_0/0.7)]">
          <div className="absolute top-1/2 left-1/2 flex w-[78%] max-w-md -translate-1/2 -rotate-1 flex-col gap-1 bg-[#f4f5f1] p-4 text-[#142019] shadow-md md:p-6">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={person.name}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                aria-live="polite"
              >
                <p className="text-2xl leading-none font-medium tracking-[-0.04em] md:text-4xl">
                  {person.name}
                </p>
                <p className="pt-2 text-sm text-pretty md:text-base">
                  {person.role}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
        {TEAM.map(({ image, name }, index) => (
          <button
            key={name}
            type="button"
            aria-label={name}
            aria-pressed={seated === index}
            onClick={() => setSeated(index)}
            onFocus={() => setSeated(index)}
            onPointerEnter={() => setSeated(index)}
            className={cn(
              "absolute size-20 -translate-1/2 cursor-pointer overflow-hidden rounded-full transition-[scale,filter] duration-500 focus-visible:ring-white/70 md:size-32",
              seated === index
                ? "scale-110 shadow-[0_0_0_3px_#ffd696]"
                : "brightness-60 grayscale",
              FOCUS
            )}
            style={{
              left: `${SEATS[index].left}%`,
              top: `${SEATS[index].top}%`,
            }}
          >
            <img src={image} alt="" className="size-full object-cover" />
          </button>
        ))}
      </div>
    </section>
  );
};

export const ArchitectureOffice = () => (
  <>
    <Header current="studio" />
    <main>
      <div className={cn("pt-14 pb-16 md:pt-20 md:pb-24", GUTTER)}>
        <h1 className={TITLE}>Studio</h1>
      </div>
      <SunStudy />
      <Table />
      <dl
        className={cn(
          "grid grid-cols-1 gap-x-8 pt-14 sm:grid-cols-3 md:pt-20",
          GUTTER
        )}
      >
        {FACTS.map(({ label, value }) => (
          <div
            key={label}
            className="flex items-baseline justify-between gap-4 border-t py-4 sm:flex-col-reverse sm:justify-end"
          >
            <dt className="text-muted-foreground text-sm">{label}</dt>
            <dd className="text-5xl font-medium tracking-[-0.05em] tabular-nums md:text-7xl">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </main>
    <Footer
      action="What we do"
      page="services"
      title="There is a seventh chair for you."
    />
  </>
);
