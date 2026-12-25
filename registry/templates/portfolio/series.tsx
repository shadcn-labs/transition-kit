"use client";

import { ArrowLeftIcon, ArrowRightIcon, XIcon } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { SERIES, photosIn } from "@/registry/templates/portfolio/data";
import type { Photo, Series } from "@/registry/templates/portfolio/data";
import { Footer } from "@/registry/templates/portfolio/footer";
import {
  DISPLAY,
  FOCUS,
  Header,
  SPRING,
} from "@/registry/templates/portfolio/layout";
import {
  Develop,
  Viewfinder,
  useAim,
} from "@/registry/templates/portfolio/photo";
import { Plate } from "@/registry/templates/portfolio/scene";
import { Tide } from "@/registry/templates/portfolio/tide";

const PLACES = [
  "md:col-span-7 md:col-start-1",
  "md:col-span-4 md:col-start-9 md:mt-48",
  "md:col-span-6 md:col-start-4",
];

const Lightbox = ({
  layoutScope,
  photo,
  position,
  onClose,
  onStep,
}: {
  layoutScope: string;
  photo: Photo;
  position: string;
  onClose: () => void;
  onStep: (step: number) => void;
}) => {
  const ref = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  React.useEffect(() => {
    const before = document.activeElement;
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = "hidden";
    ref.current?.focus({ preventScroll: true });
    return () => {
      document.documentElement.style.overflow = overflow;
      if (before instanceof HTMLElement) {
        before.focus({ preventScroll: true });
      }
    };
  }, []);

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      onClose();
    } else if (event.key === "ArrowRight") {
      onStep(1);
    } else if (event.key === "ArrowLeft") {
      onStep(-1);
    } else if (event.key === "Tab") {
      const buttons = [
        ...event.currentTarget.querySelectorAll<HTMLElement>("button"),
      ];
      const edge = event.shiftKey ? buttons[0] : buttons.at(-1);
      const { activeElement } = document;
      if (activeElement === edge || activeElement === event.currentTarget) {
        event.preventDefault();
        (event.shiftKey ? buttons.at(-1) : buttons[0])?.focus();
      }
    }
  };

  const control = cn(
    "hover:bg-muted grid size-10 cursor-pointer place-items-center rounded-full transition-colors",
    FOCUS
  );

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={photo.title}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className="fixed inset-0 z-50 flex flex-col text-sm outline-none"
    >
      <motion.div
        aria-hidden
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        onClick={onClose}
        className="bg-background absolute inset-0"
      />
      <div className="pointer-events-none relative flex min-h-0 flex-1 items-center justify-center p-4 pt-6 md:p-8">
        <motion.img
          key={photo.id}
          layoutId={reduced ? undefined : `${layoutScope}-${photo.id}`}
          transition={SPRING}
          src={photo.src}
          alt={photo.alt}
          draggable={false}
          className="object-cover"
          style={{
            aspectRatio: photo.ratio,
            width: `min(100%, calc((100svh - 8.5rem) * ${photo.ratio}))`,
          }}
        />
      </div>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        className="relative flex items-center gap-4 px-4 pb-4 md:px-6"
      >
        <p aria-live="polite" className="min-w-0 flex-1 truncate">
          {photo.title}
          <span className="text-muted-foreground">
            {" "}
            {photo.place}, {photo.year}
          </span>
        </p>
        <span className="text-muted-foreground tabular-nums">{position}</span>
        <div className="flex">
          <button
            type="button"
            aria-label="Previous photo"
            onClick={() => onStep(-1)}
            className={control}
          >
            <ArrowLeftIcon aria-hidden className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Next photo"
            onClick={() => onStep(1)}
            className={control}
          >
            <ArrowRightIcon aria-hidden className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className={control}
          >
            <XIcon aria-hidden className="size-4" />
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const SeriesPage = ({ next, series }: { next: Series; series: Series }) => {
  const scope = React.useId();
  const { aim, aimed } = useAim();
  const [openId, setOpenId] = React.useState<string | null>(null);
  const photos = photosIn(series.slug);
  const openIndex = photos.findIndex((photo) => photo.id === openId);
  const { scrollY } = useScroll();
  const rise = useTransform(scrollY, [0, 700], [0, 1]);

  const step = (delta: number) =>
    setOpenId(photos[(openIndex + delta + photos.length) % photos.length].id);

  return (
    <>
      <main>
        <section className="relative flex h-svh min-h-[36rem] flex-col">
          <Header current="work" />
          <Plate series={series}>
            <h1 data-wet className={DISPLAY}>
              {series.title}
            </h1>
          </Plate>
          <Tide level={0.8} rise={rise} />
        </section>
        <div className="px-4 md:px-6">
          <ul className="grid items-start gap-x-6 gap-y-14 pt-20 md:grid-cols-12 md:gap-y-28 md:pt-32">
            {photos.map((photo, index) => (
              <li key={photo.id} className={PLACES[index % PLACES.length]}>
                <button
                  type="button"
                  aria-label={`Open ${photo.title}, ${photo.place}`}
                  onClick={() => setOpenId(photo.id)}
                  {...aim(photo.id)}
                  className={cn("relative block w-full cursor-pointer", FOCUS)}
                >
                  <span
                    className="bg-muted block overflow-hidden"
                    style={{ aspectRatio: photo.ratio }}
                  >
                    <Develop>
                      <motion.img
                        layoutId={`${scope}-${photo.id}`}
                        src={photo.src}
                        alt={photo.alt}
                        loading={index === 0 ? "eager" : "lazy"}
                        draggable={false}
                        className="size-full object-cover"
                      />
                    </Develop>
                  </span>
                  {aimed === photo.id && (
                    <Viewfinder
                      layoutId={`${scope}-viewfinder`}
                      exposure={photo.exposure}
                    />
                  )}
                </button>
                <div className="flex justify-between gap-6 pt-3 text-sm">
                  <p>
                    {photo.title}
                    <span className="text-muted-foreground block">
                      {photo.note}
                    </span>
                  </p>
                  <p className="text-muted-foreground shrink-0 text-right">
                    {photo.place}
                    <span className="block tabular-nums">{photo.year}</span>
                  </p>
                </div>
                <motion.ul
                  aria-label={`Colours in ${photo.title}`}
                  initial="flat"
                  whileInView="tall"
                  viewport={{ once: true }}
                  transition={{ staggerChildren: 0.07 }}
                  className="flex pt-4"
                >
                  {photo.palette.map((colour) => (
                    <li key={colour} className="flex-1">
                      <motion.span
                        variants={{ flat: { scaleY: 0 }, tall: { scaleY: 1 } }}
                        className="block h-12 origin-top md:h-16"
                        style={{ backgroundColor: colour }}
                      />
                      <span className="text-muted-foreground block pt-1.5 font-mono text-[0.65rem]">
                        {colour}
                      </span>
                    </li>
                  ))}
                </motion.ul>
                <p className="text-muted-foreground flex justify-between gap-4 pt-3 font-mono text-[0.7rem] whitespace-pre">
                  <span>{photo.coordinates}</span>
                  <span>{photo.exposure}</span>
                </p>
              </li>
            ))}
          </ul>
        </div>
      </main>
      <Footer
        label="Next series"
        page={`work/${next.slug}`}
        title={next.title}
      />
      <AnimatePresence>
        {openIndex !== -1 && (
          <Lightbox
            key="lightbox"
            layoutScope={scope}
            photo={photos[openIndex]}
            position={`${openIndex + 1} / ${photos.length}`}
            onClose={() => setOpenId(null)}
            onStep={step}
          />
        )}
      </AnimatePresence>
    </>
  );
};

/** One series, by its `slug` in `SERIES`. Renders nothing for an unknown slug, so send those to your 404 page. */
export const PortfolioSeries = ({ slug }: { slug: string }) => {
  const index = SERIES.findIndex((series) => series.slug === slug);
  if (index === -1) {
    return null;
  }
  return (
    <SeriesPage
      key={slug}
      series={SERIES[index]}
      next={SERIES[(index + 1) % SERIES.length]}
    />
  );
};
