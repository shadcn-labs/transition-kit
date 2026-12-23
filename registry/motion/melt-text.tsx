"use client";

import {
  motion,
  useMotionTemplate,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import type { HTMLMotionProps } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const TRAIL = { damping: 24, mass: 1, stiffness: 120 } as const;
const SPREAD = { damping: 26, mass: 1, stiffness: 170 } as const;

const SPOT =
  "circle var(--melt-r) at calc(var(--melt-x) + 0.3em) calc(var(--melt-y) + 0.3em)";
const OUTSIDE = `radial-gradient(${SPOT}, transparent 45%, #000 70%)`;
const INSIDE = `radial-gradient(${SPOT}, #000 72%, transparent 92%)`;
const SOFT_INSIDE = `radial-gradient(${SPOT}, #000 28%, rgb(0 0 0 / 0.5) 50%, transparent 72%)`;
const SOFT_OUTSIDE = `radial-gradient(${SPOT}, transparent 28%, rgb(0 0 0 / 0.5) 50%, #000 72%)`;

const mask = (image: string): React.CSSProperties => ({
  WebkitMaskImage: image,
  maskImage: image,
});

type MeltTextProps = Omit<HTMLMotionProps<"span">, "children"> & {
  children: string;
  /** Radius of the melted spot, in em. */
  radius?: number;
  /** How far the letters run into each other, in em. */
  melt?: number;
};

const MeltText = ({
  children,
  radius = 1,
  melt = 0.08,
  className,
  style,
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  onPointerCancel,
  ...props
}: MeltTextProps) => {
  const filterId = `melt-${React.useId().replaceAll(/\W/gu, "")}`;
  const reducedMotion = useReducedMotion();
  const x = useSpring(0, TRAIL);
  const y = useSpring(0, TRAIL);
  const spread = useSpring(0, SPREAD);
  const size = useTransform(spread, (value) => Math.max(0, value));
  const visibility = useTransform(size, (value) =>
    value > 0.005 ? "visible" : "hidden"
  );

  const follow = (event: React.PointerEvent<HTMLSpanElement>) => {
    if (reducedMotion) {
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const nextX = event.clientX - rect.left;
    const nextY = event.clientY - rect.top;
    if (size.get() <= 0.005) {
      x.jump(nextX);
      y.jump(nextY);
    } else {
      x.set(nextX);
      y.set(nextY);
    }
    spread.set(radius);
  };

  const settle = () => spread.set(0);

  return (
    <motion.span
      data-slot="melt-text"
      className={cn("relative inline-block", className)}
      style={
        {
          ...style,
          "--melt-r": useMotionTemplate`${size}em`,
          "--melt-x": useMotionTemplate`${x}px`,
          "--melt-y": useMotionTemplate`${y}px`,
        } as HTMLMotionProps<"span">["style"]
      }
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        follow(event);
      }}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        follow(event);
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        settle();
      }}
      onPointerCancel={(event) => {
        onPointerCancel?.(event);
        settle();
      }}
      {...props}
    >
      <span
        data-slot="melt-text-label"
        className="-m-[0.3em] block p-[0.3em]"
        style={mask(OUTSIDE)}
      >
        {children}
      </span>
      <motion.span
        aria-hidden="true"
        data-slot="melt-text-spot"
        className="pointer-events-none absolute -inset-[0.3em] select-none"
        style={{ ...mask(INSIDE), filter: `url(#${filterId})`, visibility }}
      >
        <span className="absolute inset-0 p-[0.3em]" style={mask(SOFT_OUTSIDE)}>
          {children}
        </span>
        <span
          className="absolute inset-0 mix-blend-plus-lighter"
          style={mask(SOFT_INSIDE)}
        >
          <span
            className="block p-[0.3em]"
            style={{ filter: `blur(${melt}em)` }}
          >
            {children}
          </span>
        </span>
      </motion.span>
      <svg aria-hidden="true" className="absolute size-0">
        <filter id={filterId} colorInterpolationFilters="sRGB">
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 14 -3.8" />
          <feGaussianBlur stdDeviation="0.4" />
        </filter>
      </svg>
    </motion.span>
  );
};

export { MeltText };
export type { MeltTextProps };
