"use client";

import { motion, useScroll, useTransform } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { PERSON, RECORD, WORK_WITH } from "@/registry/templates/portfolio/data";
import { Day } from "@/registry/templates/portfolio/day";
import { Footer } from "@/registry/templates/portfolio/footer";
import { DISPLAY, Header } from "@/registry/templates/portfolio/layout";
import { Develop } from "@/registry/templates/portfolio/photo";

const Rows = ({
  rows,
  title,
}: {
  rows: { detail: string; label: string }[];
  title: string;
}) => (
  <section>
    <h2 className="text-muted-foreground pb-4 text-sm">{title}</h2>
    <dl className="text-sm">
      {rows.map(({ detail, label }) => (
        <div
          key={label}
          className="flex justify-between gap-6 border-t py-3 last:border-b"
        >
          <dt>{label}</dt>
          <dd className="text-muted-foreground text-right tabular-nums">
            {detail}
          </dd>
        </div>
      ))}
    </dl>
  </section>
);

export const PortfolioAbout = () => {
  const ref = React.useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    offset: ["start end", "end start"],
    target: ref,
  });
  const y = useTransform(scrollYProgress, [0, 1], ["-12%", "12%"]);

  return (
    <>
      <Header current="about" />
      <main className="pt-24 md:pt-32">
        <h1 className={cn("max-w-[14ch] px-4 md:px-6", DISPLAY)}>
          I grew up above a boatyard.
        </h1>
        <div className="pt-14 md:pt-20">
          <Day />
        </div>
        <div className="grid items-end gap-x-6 gap-y-12 px-4 pt-16 md:grid-cols-12 md:px-6 md:pt-28">
          <div
            ref={ref}
            className="bg-muted aspect-[4/5] overflow-hidden md:col-span-5"
          >
            <Develop>
              <motion.img
                src="/images/motion/coast-harbour.webp"
                alt="The harbour below the hill"
                style={{ scale: 1.25, y }}
                className="size-full object-cover"
              />
            </Develop>
          </div>
          <div className="flex max-w-2xl flex-col gap-6 text-xl leading-snug font-medium tracking-[-0.02em] text-pretty md:col-span-6 md:col-start-7 md:text-3xl">
            <p>
              I still work the same way: arrive early, talk first, and wait for
              the light to do something worth keeping.
            </p>
            <p className="text-muted-foreground">{PERSON.intro}</p>
          </div>
        </div>
        <div className="grid gap-12 px-4 pt-20 md:grid-cols-2 md:gap-6 md:px-6 md:pt-28">
          <Rows title="What I take on" rows={WORK_WITH} />
          <Rows
            title="Shows and books"
            rows={RECORD.map(({ detail, year }) => ({
              detail: year,
              label: detail,
            }))}
          />
        </div>
      </main>
      <Footer label="Mornings are open" page="contact" title="Get in touch" />
    </>
  );
};
