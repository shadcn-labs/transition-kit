"use client";

import { useMotionValueEvent, useScroll, useTransform } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { SERIES, photosIn } from "@/registry/templates/portfolio/data";
import type { Series } from "@/registry/templates/portfolio/data";
import {
  DISPLAY,
  FOCUS,
  PortfolioLink,
} from "@/registry/templates/portfolio/layout";
import { Tide } from "@/registry/templates/portfolio/tide";

const placesOf = (slug: string) =>
  [...new Set(photosIn(slug).map(({ place }) => place))].join(", ");

/** Scroll length of the stage in series: the extra bit lets the tide go out after the last one. */
const TRAVEL = SERIES.length - 1 + 0.4;

/** A series' cover with its title, both ready to go under water. */
export const Plate = ({
  series,
  children,
}: {
  series: Series;
  /** The title. Mark the text `data-wet`. */
  children: React.ReactNode;
}) => {
  const [cover, ...others] = photosIn(series.slug);
  return (
    <div className="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)_auto] gap-x-6 px-4 pt-6 pb-[13svh] md:grid-cols-12 md:grid-rows-[minmax(0,1fr)_auto] md:px-6 md:pb-[9svh]">
      <div className="flex justify-between gap-6 text-sm md:col-span-5 md:flex-col md:justify-start">
        <p className="max-w-sm text-pretty">{series.story}</p>
        <p className="text-muted-foreground shrink-0 text-right max-sm:hidden md:text-left">
          {placesOf(series.slug)}
          <span className="block tabular-nums">{series.years}</span>
        </p>
      </div>
      <div className="flex min-h-0 items-end justify-end gap-3 pt-6 md:col-span-7 md:row-span-2 md:pt-0">
        <div className="hidden w-[18%] flex-col gap-3 self-start md:flex">
          {others.map((photo) => (
            <img
              key={photo.id}
              data-wet
              src={photo.src}
              alt=""
              crossOrigin="anonymous"
              draggable={false}
              className="aspect-[4/5] w-full object-cover"
            />
          ))}
        </div>
        <img
          data-wet
          src={cover.src}
          alt={cover.alt}
          crossOrigin="anonymous"
          draggable={false}
          className="h-full min-h-0 w-full object-cover md:w-[74%]"
        />
      </div>
      <div className="pt-4 md:col-span-5 md:row-start-2 md:self-end md:whitespace-nowrap">
        {children}
      </div>
    </div>
  );
};

/** Pinned while you scroll: the tide covers each series and leaves the next one behind. */
export const SeriesStage = () => {
  const ref = React.useRef<HTMLElement>(null);
  const [index, setIndex] = React.useState(0);
  const { scrollYProgress } = useScroll({
    offset: ["start start", "end end"],
    target: ref,
  });
  const at = useTransform(scrollYProgress, (progress) => progress * TRAVEL);
  const rise = useTransform(at, (value) => {
    if (value > SERIES.length - 1) {
      return (SERIES.length - 1 - value) * 1.2;
    }
    const dry = (Math.abs(value - Math.floor(value) - 0.5) - 0.07) / 0.3;
    const eased = Math.min(Math.max(dry, 0), 1);
    return 1 - eased * eased * (3 - 2 * eased);
  });
  useMotionValueEvent(at, "change", (value) =>
    setIndex(Math.min(Math.round(value), SERIES.length - 1))
  );
  const series = SERIES[index];

  const jump = (to: number) => {
    const section = ref.current;
    if (section) {
      const travel = section.offsetHeight - window.innerHeight;
      window.scrollTo({
        behavior: "smooth",
        top:
          section.getBoundingClientRect().top +
          window.scrollY +
          (travel * to) / TRAVEL,
      });
    }
  };

  return (
    <section
      ref={ref}
      aria-label="Series"
      style={{ height: `${SERIES.length * 115}svh` }}
    >
      <div className="sticky top-0 flex h-svh min-h-[34rem] flex-col overflow-hidden">
        <div className="flex justify-between gap-6 px-4 pt-5 text-sm md:px-6">
          <span className="whitespace-nowrap tabular-nums">
            {index + 1} of {SERIES.length}
          </span>
          <div className="flex flex-wrap justify-end gap-x-4 md:gap-x-5">
            {SERIES.map(({ slug, title }, item) => (
              <button
                key={slug}
                type="button"
                aria-pressed={item === index}
                onClick={() => jump(item)}
                className={cn(
                  "text-muted-foreground hover:text-foreground aria-pressed:text-foreground cursor-pointer rounded-sm transition-colors",
                  FOCUS
                )}
              >
                {title}
              </button>
            ))}
          </div>
        </div>
        <Plate key={series.slug} series={series}>
          <PortfolioLink
            page={`work/${series.slug}`}
            className={cn("block w-fit rounded-md", FOCUS)}
          >
            <span data-wet className={cn("block", DISPLAY)}>
              {series.title}
            </span>
          </PortfolioLink>
        </Plate>
        <Tide scene={series.slug} level={0.84} rise={rise} />
      </div>
    </section>
  );
};
