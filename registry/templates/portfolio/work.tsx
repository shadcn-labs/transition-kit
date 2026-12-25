"use client";

import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { Chart } from "@/registry/templates/portfolio/chart";
import { PHOTOS, SERIES } from "@/registry/templates/portfolio/data";
import { Footer } from "@/registry/templates/portfolio/footer";
import {
  DISPLAY,
  EASE,
  FOCUS,
  Header,
  PortfolioLink,
  SPRING,
} from "@/registry/templates/portfolio/layout";
import {
  Develop,
  Viewfinder,
  useAim,
} from "@/registry/templates/portfolio/photo";

const FILTERS = ["All", "Coast", "People"] as const;
const VIEWS = ["chart", "grid", "list"] as const;

/** Where each photo sits in the twelve-column grid, three to a row. */
const PLACES = [
  "md:col-span-5",
  "md:col-span-3 md:mt-40",
  "md:col-span-4 md:mt-16",
  "md:col-span-4 md:mt-10",
  "md:col-span-3 md:mt-28",
  "md:col-span-5",
  "md:col-span-5 md:mt-12",
  "md:col-span-4 md:mt-32",
  "md:col-span-3",
];

const seriesOf = (slug: string) =>
  SERIES.find((series) => series.slug === slug) ?? SERIES[0];

const TextToggle = <T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
}) => (
  <div role="group" aria-label={label} className="flex gap-3.5">
    {options.map((option) => (
      <button
        key={option}
        type="button"
        aria-pressed={option === value}
        onClick={() => onChange(option)}
        className={cn(
          "text-muted-foreground hover:text-foreground aria-pressed:text-foreground cursor-pointer rounded-sm py-1 capitalize transition-colors",
          FOCUS
        )}
      >
        {option}
      </button>
    ))}
  </div>
);

export const PortfolioWork = () => {
  const scope = React.useId();
  const [filter, setFilter] = React.useState<(typeof FILTERS)[number]>("All");
  const [view, setView] = React.useState<(typeof VIEWS)[number]>("chart");
  const [touched, setTouched] = React.useState(false);
  const [hovered, setHovered] = React.useState(PHOTOS[0].id);
  const { aim, aimed } = useAim();

  const photos = PHOTOS.filter(
    ({ series }) => filter === "All" || seriesOf(series).kind === filter
  );
  const preview = photos.find((photo) => photo.id === hovered) ?? photos[0];
  const grid = view === "grid";

  return (
    <>
      <Header current="work" />
      <main className="pt-10 md:pt-14">
        <h1 className={cn("px-4 md:px-6", DISPLAY)}>Work</h1>
        <div className="bg-background/90 sticky top-0 z-20 mt-4 flex items-center justify-between px-4 py-3 text-sm backdrop-blur-md md:px-6">
          <TextToggle
            label="Filter"
            options={FILTERS}
            value={filter}
            onChange={(next) => {
              setTouched(true);
              setFilter(next);
            }}
          />
          <TextToggle
            label="View"
            options={VIEWS}
            value={view}
            onChange={(next) => {
              setTouched(true);
              setView(next);
            }}
          />
        </div>
        {view === "chart" ? (
          <Chart photos={photos} />
        ) : (
          <div className="relative px-4 pt-4 md:px-6">
            <ul
              className={cn(
                grid
                  ? "grid grid-cols-2 items-start gap-x-4 gap-y-10 md:grid-cols-12 md:gap-x-6 md:gap-y-20"
                  : "flex flex-col md:w-7/12"
              )}
            >
              {photos.map((photo, index) => {
                const { onFocus, onPointerEnter, ...leave } = aim(photo.id);
                return (
                  <motion.li
                    key={photo.id}
                    layout="position"
                    initial={touched ? { opacity: 0, scale: 0.96 } : false}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ ...SPRING, delay: index * 0.015 }}
                    onFocus={() => {
                      setHovered(photo.id);
                      onFocus();
                    }}
                    onPointerEnter={(event) => {
                      setHovered(photo.id);
                      onPointerEnter(event);
                    }}
                    {...leave}
                    className={cn(
                      grid
                        ? cn(
                            index % 3 === 0 && "max-md:col-span-2",
                            PLACES[index % PLACES.length]
                          )
                        : "border-border border-t last:border-b"
                    )}
                  >
                    <PortfolioLink
                      page={`work/${photo.series}`}
                      className={cn(
                        "group w-full text-sm",
                        FOCUS,
                        grid
                          ? "flex flex-col gap-2.5"
                          : "flex items-center gap-4 py-2"
                      )}
                    >
                      <span
                        className={cn(
                          "relative shrink-0",
                          grid ? "w-full" : "w-14"
                        )}
                      >
                        <motion.span
                          layout
                          transition={SPRING}
                          className={cn(
                            "bg-muted block overflow-hidden",
                            grid ? "w-full" : "h-14"
                          )}
                          style={{ aspectRatio: photo.ratio }}
                        >
                          <Develop>
                            <img
                              src={photo.src}
                              alt={photo.alt}
                              loading={index < 3 ? "eager" : "lazy"}
                              draggable={false}
                              className="size-full object-cover"
                            />
                          </Develop>
                        </motion.span>
                        {grid && aimed === photo.id && (
                          <Viewfinder
                            layoutId={`${scope}-viewfinder`}
                            exposure={photo.exposure}
                          />
                        )}
                      </span>
                      <motion.span
                        key={view}
                        initial={touched ? { opacity: 0 } : false}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.3, duration: 0.3 }}
                        className={cn(
                          "flex min-w-0 gap-x-4",
                          grid
                            ? "justify-between"
                            : "text-muted-foreground group-hover:text-foreground group-focus-visible:text-foreground flex-1 items-center transition-colors"
                        )}
                      >
                        <span
                          className={cn(
                            "truncate",
                            !grid && "text-foreground flex-1 text-base"
                          )}
                        >
                          {photo.title}
                        </span>
                        <span
                          className={cn(
                            "text-muted-foreground truncate",
                            grid ? "max-md:hidden" : "w-32 max-sm:hidden"
                          )}
                        >
                          {seriesOf(photo.series).title}
                        </span>
                        {!grid && (
                          <span className="tabular-nums">{photo.year}</span>
                        )}
                      </motion.span>
                    </PortfolioLink>
                  </motion.li>
                );
              })}
            </ul>
            <AnimatePresence>
              {!grid && preview && (
                <motion.div
                  key="preview"
                  aria-hidden
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { delay: 0.25 } }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  className="pointer-events-none absolute inset-y-0 right-6 w-[32%] pt-4 max-md:hidden"
                >
                  <div className="sticky top-16 grid">
                    <AnimatePresence initial={false}>
                      <motion.img
                        key={preview.id}
                        src={preview.src}
                        alt=""
                        initial={{ clipPath: "inset(100% 0% 0% 0%)" }}
                        animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
                        exit={{ opacity: 0.99 }}
                        transition={{ duration: 0.55, ease: EASE }}
                        className="col-start-1 row-start-1 aspect-[4/5] w-full object-cover"
                      />
                    </AnimatePresence>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </main>
      <Footer label="Mornings are open" page="contact" title="Get in touch" />
    </>
  );
};
