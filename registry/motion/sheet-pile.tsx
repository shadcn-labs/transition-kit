"use client";

import { useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const REST_ANGLES = [-1.1, 1.4, -0.7, 0.9, -1.6, 0.5] as const;
const TIP_ANGLE = 48;
const SINK = 0.045;
const PEEK = 11;
const THUD = 5;

const clamp = (value: number, low = 0, high = 1) =>
  Math.min(high, Math.max(low, value));

const settle = (value: number) => 1 - (1 - value) ** 2.4;

const thudOf = (share: number) =>
  share > 0.8 && share < 1 ? Math.sin(((share - 0.8) / 0.2) * Math.PI) : 0;

const placeSheet = (
  node: HTMLElement,
  slot: number,
  travel: number,
  still: boolean
) => {
  const arrived = slot === 0 ? 1 : clamp(travel - slot + 1);
  const buried = Math.max(travel - slot, 0);
  const next = clamp(buried);
  const { style } = node;
  style.opacity = arrived === 0 ? "0" : "1";
  style.pointerEvents = arrived === 0 ? "none" : "auto";
  style.setProperty("--dim", clamp(buried * 0.16, 0, 0.5).toFixed(3));
  if (still) {
    style.transform = "none";
    style.opacity = String(arrived);
    return;
  }
  const eased = settle(arrived);
  const side = slot % 2 === 0 ? -1 : 1;
  const rest = slot === 0 ? 0 : REST_ANGLES[slot % REST_ANGLES.length];
  const y = (1 - eased) * 118 - buried * SINK * 100;
  const drop = -buried * PEEK + thudOf(next) * THUD;
  const scale = (1 - buried * SINK) * (1 - thudOf(next) * 0.006);
  const spin = rest * eased + side * 7 * (1 - eased);
  style.transform = `translate3d(0, calc(${y.toFixed(3)}% + ${drop.toFixed(2)}px), 0) rotateX(${(-TIP_ANGLE * (1 - eased)).toFixed(2)}deg) rotateZ(${spin.toFixed(3)}deg) scale(${scale.toFixed(4)})`;
  style.setProperty("--air", (1 - eased).toFixed(3));
};

type SheetPileProps = React.ComponentProps<"section"> & {
  /** Screens of scrolling each sheet takes to land. */
  pace?: number;
  /** The scrolling element, when it isn't the page. It needs `position: relative`. */
  container?: React.RefObject<HTMLElement | null>;
};

const SheetPile = ({
  pace = 0.8,
  container,
  className,
  style,
  children,
  ...props
}: SheetPileProps) => {
  const still = useReducedMotion() ?? false;
  const rootRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const nodes = React.useRef<(HTMLDivElement | null)[]>([]);
  const sheets = React.Children.toArray(children);
  const steps = Math.max(sheets.length - 1, 0);
  const { scrollYProgress } = useScroll({
    container,
    offset: ["start start", "end end"],
    target: rootRef,
  });

  const place = React.useCallback(
    (progress: number) => {
      const travel = Math.min(progress * (steps + 0.25), steps);
      for (const [slot, node] of nodes.current.entries()) {
        if (node) {
          placeSheet(node, slot, travel, still);
        }
      }
    },
    [steps, still]
  );

  useMotionValueEvent(scrollYProgress, "change", place);
  React.useLayoutEffect(() => {
    place(scrollYProgress.get());
  }, [place, scrollYProgress]);

  const reveal = (slot: number) => {
    const { current: root } = rootRef;
    const { current: stage } = stageRef;
    if (!(root && stage)) {
      return;
    }
    const scroller = container?.current ?? null;
    const top = scroller?.getBoundingClientRect().top ?? 0;
    const track = root.offsetHeight - stage.offsetHeight;
    (scroller ?? window).scrollBy({
      behavior: still ? "auto" : "smooth",
      top:
        root.getBoundingClientRect().top -
        top +
        (slot / (steps + 0.25)) * track,
    });
  };

  return (
    <section
      ref={rootRef}
      data-slot="sheet-pile"
      {...props}
      className={cn("relative w-full [--sheet-pile-height:100svh]", className)}
      style={{
        height: `calc(var(--sheet-pile-height) * ${1 + (steps + 0.25) * pace})`,
        ...style,
      }}
    >
      <div
        ref={stageRef}
        data-slot="sheet-pile-stage"
        className="@container sticky top-0 grid h-(--sheet-pile-height) grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] justify-items-center overflow-clip px-5 pt-12 pb-8 [perspective:1300px]"
      >
        {sheets.map((sheet, slot) => (
          <div
            key={slot}
            ref={(node) => {
              nodes.current[slot] = node;
            }}
            data-slot="sheet-pile-layer"
            onFocus={(event) => {
              if (event.target.matches(":focus-visible")) {
                reveal(slot);
              }
            }}
            className="relative col-start-1 row-start-1 grid size-full max-w-4xl grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] origin-bottom"
            style={{ opacity: slot === 0 ? 1 : 0 }}
          >
            <div
              aria-hidden
              className="absolute inset-x-6 -bottom-2 h-10 translate-y-[calc(var(--air,0)*60px)] rounded-full bg-black/30 opacity-[calc(1-var(--air,0)*0.8)] blur-xl dark:bg-black/70"
            />
            {sheet}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 rounded-(--sheet-pile-radius,1rem) bg-black opacity-[var(--dim,0)]"
            />
          </div>
        ))}
      </div>
    </section>
  );
};

const SheetPileSheet = ({
  className,
  ...props
}: React.ComponentProps<"article">) => (
  <article
    data-slot="sheet-pile-sheet"
    {...props}
    className={cn(
      "bg-card text-card-foreground relative size-full overflow-hidden rounded-(--sheet-pile-radius,1rem) shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_-6px_24px_-12px_rgb(0_0_0/0.25)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08)]",
      className
    )}
  />
);

export { SheetPile, SheetPileSheet };
export type { SheetPileProps };
