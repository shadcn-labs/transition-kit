"use client";

import { ArrowUpIcon } from "lucide-react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import type { MotionValue } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const FOLLOW = { damping: 40, mass: 0.4, stiffness: 420 } as const;
const RIDE_END = 0.42;
const OPEN_FROM = 0.47;
const OPEN_TO = 0.88;

const clamp = (value: number, low = 0, high = 1) =>
  Math.min(high, Math.max(low, value));

const glide = (value: number) => {
  const share = clamp(value);
  return share * share * share * (share * (share * 6 - 15) + 10);
};

const openShare = (progress: number) =>
  glide((progress - OPEN_FROM) / (OPEN_TO - OPEN_FROM));

const rideShare = (progress: number) => {
  const share = clamp(progress / RIDE_END);
  return share * share * (3 - 2 * share);
};

type LiftDoorsProps = Omit<React.ComponentProps<"section">, "title"> & {
  /** The headline across the closed doors. It is cut down the middle. */
  door: React.ReactNode;
  /** What the doors open onto, such as a photo. Fills the frame. */
  scene: React.ReactNode;
  /** The floor the ride starts on. */
  from?: number;
  /** The floor it stops at. */
  to?: number;
  /** Screens of scrolling the whole ride takes. */
  length?: number;
  /** The scrolling element, when it isn't the page. It needs `position: relative`. */
  container?: React.RefObject<HTMLElement | null>;
};

const Door = ({
  side,
  open,
  children,
}: {
  side: "left" | "right";
  open: MotionValue<number>;
  children: React.ReactNode;
}) => {
  const left = side === "left";
  const x = useTransform(open, (value) => `${(left ? -1 : 1) * value * 101}%`);
  return (
    <motion.div
      aria-hidden={!left || undefined}
      inert={!left}
      data-slot="lift-doors-door"
      data-side={side}
      style={{ x }}
      className={cn(
        "bg-muted absolute inset-y-0 w-1/2 overflow-hidden",
        left
          ? "left-0 shadow-[8px_0_30px_rgb(0_0_0/0.35)]"
          : "right-0 shadow-[-8px_0_30px_rgb(0_0_0/0.35)]"
      )}
    >
      <div
        aria-hidden
        className="absolute inset-0 bg-[repeating-linear-gradient(90deg,rgb(0_0_0/0.022)_0_1px,transparent_1px_3px)] dark:bg-[repeating-linear-gradient(90deg,rgb(255_255_255/0.02)_0_1px,transparent_1px_3px)]"
      />
      <div
        aria-hidden
        className={cn(
          "absolute inset-0 from-black/15 via-white/25 via-35% to-black/10 dark:from-black/50 dark:via-white/[0.05] dark:to-black/40",
          left ? "bg-linear-to-l" : "bg-linear-to-r"
        )}
      />
      <div
        className={cn(
          "absolute inset-y-0 grid w-[200%] place-items-center p-6",
          left ? "left-0" : "right-0"
        )}
      >
        {children}
      </div>
      <div
        aria-hidden
        className={cn(
          "absolute inset-y-0 w-px bg-black/30 dark:bg-white/20",
          left ? "right-0" : "left-0"
        )}
      />
    </motion.div>
  );
};

const LiftDoors = ({
  door,
  scene,
  from = 1,
  to = 12,
  length = 3.4,
  container,
  className,
  style,
  children,
  ...props
}: LiftDoorsProps) => {
  const still = useReducedMotion() ?? false;
  const rootRef = React.useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    container,
    offset: ["start start", "end end"],
    target: rootRef,
  });
  const followed = useSpring(scrollYProgress, FOLLOW);
  const progress = still ? scrollYProgress : followed;
  const [arrived, setArrived] = React.useState(false);
  const [inside, setInside] = React.useState(false);

  useMotionValueEvent(progress, "change", (value) => {
    setArrived(value >= RIDE_END);
    setInside(value > 0.72);
  });

  const reveal = () => {
    const { current: root } = rootRef;
    if (!root) {
      return;
    }
    const scroller = container?.current ?? null;
    const bottom = scroller
      ? scroller.getBoundingClientRect().top + scroller.clientHeight
      : window.innerHeight;
    (scroller ?? window).scrollBy({
      behavior: still ? "auto" : "smooth",
      top: root.getBoundingClientRect().bottom - bottom,
    });
  };

  const open = useTransform(progress, openShare);
  const floor = useTransform(
    progress,
    (value) => from + (to - from) * rideShare(value)
  );
  const digits = useTransform(floor, (value) => {
    const near = Math.round(value);
    const off = value - near;
    const pulled = Math.sign(off) * Math.max(Math.abs(off) * 2 - 0.4, 0) * 0.8;
    return still ? "0%" : `${(pulled * 100).toFixed(1)}%`;
  });
  const shown = useTransform(floor, (value) => String(Math.round(value)));
  const passing = useTransform(
    floor,
    (value) => `0 ${still ? 0 : (value * 100).toFixed(2)}%`
  );
  const crack = useTransform(open, (value) => (value > 0.02 ? 0 : 1));
  const zoom = useTransform(open, (value) => (still ? 1 : 1.24 - value * 0.24));
  const dark = useTransform(open, (value) => 0.72 * (1 - value));
  const panel = useTransform(open, [0, 0.35], [1, 0]);

  return (
    <section
      ref={rootRef}
      data-slot="lift-doors"
      {...props}
      className={cn("relative w-full [--lift-doors-height:100svh]", className)}
      style={{
        height: `calc(var(--lift-doors-height) * ${length})`,
        ...style,
      }}
    >
      <div
        data-slot="lift-doors-stage"
        className="@container sticky top-0 isolate h-(--lift-doors-height) overflow-clip bg-black"
      >
        <motion.div
          data-slot="lift-doors-scene"
          style={{ scale: zoom }}
          className="absolute inset-0"
        >
          {scene}
          <motion.div
            aria-hidden
            style={{ opacity: dark }}
            className="absolute inset-0 bg-black"
          />
        </motion.div>
        {children ? (
          <div
            data-slot="lift-doors-content"
            data-inside={inside || undefined}
            onFocus={(event) => {
              if (!inside && event.target.matches(":focus-visible")) {
                reveal();
              }
            }}
            className="absolute inset-0 translate-y-4 not-data-inside:pointer-events-none text-white opacity-0 transition-[opacity,translate] duration-500 ease-out focus-within:translate-y-0 focus-within:opacity-100 data-inside:translate-y-0 data-inside:opacity-100 motion-reduce:translate-y-0"
          >
            {children}
          </div>
        ) : null}
        <div className="pointer-events-none absolute inset-0 overflow-clip">
          <Door side="left" open={open}>
            {door}
          </Door>
          <Door side="right" open={open}>
            {door}
          </Door>
          <motion.div
            aria-hidden
            data-slot="lift-doors-crack"
            style={{ backgroundPosition: passing, opacity: crack }}
            className="absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2 bg-[linear-gradient(180deg,rgb(20_14_6)_0_18%,#ffe2a8_30%_70%,rgb(20_14_6)_82%_100%)] bg-[length:100%_50%] shadow-[0_0_18px_2px_rgb(255_205_120/0.45)]"
          />
        </div>
        <motion.div
          aria-hidden
          data-slot="lift-doors-floor"
          style={{ opacity: panel }}
          className="absolute top-5 left-1/2 flex h-10 -translate-x-1/2 items-center gap-2 rounded-md bg-neutral-950 px-3 text-amber-400 shadow-[inset_0_1px_4px_rgb(0_0_0),0_0_0_1px_rgb(255_255_255/0.12),0_4px_14px_rgb(0_0_0/0.25)]"
        >
          <ArrowUpIcon
            data-arrived={arrived || undefined}
            className="size-3.5 transition-opacity duration-300 data-arrived:opacity-25"
            strokeWidth={3}
          />
          <span className="block h-6 min-w-[2ch] overflow-clip text-right font-mono text-lg leading-6 font-semibold tabular-nums [text-shadow:0_0_10px_currentColor]">
            <motion.span style={{ y: digits }} className="block">
              {shown}
            </motion.span>
          </span>
        </motion.div>
      </div>
    </section>
  );
};

export { LiftDoors };
export type { LiftDoorsProps };
