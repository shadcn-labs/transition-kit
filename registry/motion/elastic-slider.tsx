"use client";

import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const RELEASE = { bounce: 0.5, duration: 0.6, type: "spring" } as const;
const MAX_STRETCH = 28;

const rubber = (distance: number) =>
  Math.sign(distance) *
  MAX_STRETCH *
  (1 - Math.exp(-Math.abs(distance) / (MAX_STRETCH * 2)));

const decimalsOf = (step: number) => (String(step).split(".")[1] ?? "").length;

type ElasticSliderProps = Omit<
  React.ComponentProps<"div">,
  "defaultValue" | "onChange"
> & {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Accessible name of the slider. */
  label?: string;
  /** Formats the value for screen readers. */
  formatValue?: (value: number) => string;
  startIcon?: React.ReactNode;
  endIcon?: React.ReactNode;
};

const ElasticSlider = ({
  value: valueProp,
  defaultValue,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  label = "Value",
  formatValue = String,
  startIcon,
  endIcon,
  className,
  ...props
}: ElasticSliderProps) => {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue ?? min);
  const value = valueProp ?? uncontrolled;
  const [active, setActive] = React.useState(false);
  const reduceMotion = useReducedMotion();
  const rect = React.useRef<DOMRect | null>(null);

  const overflow = useMotionValue(0);
  const scaleX = useTransform(overflow, (amount) => {
    const width = rect.current?.width ?? 200;
    return 1 + Math.abs(amount) / width;
  });
  const scaleY = useTransform(
    overflow,
    (amount) => 1 - (Math.abs(amount) / MAX_STRETCH) * 0.3
  );
  const transformOrigin = useTransform(overflow, (amount) =>
    amount < 0 ? "right center" : "left center"
  );
  const startX = useTransform(overflow, (amount) => Math.min(amount, 0) * 0.6);
  const endX = useTransform(overflow, (amount) => Math.max(amount, 0) * 0.6);

  const set = (raw: number) => {
    const snapped = Math.round((raw - min) / step) * step + min;
    const next = Number(
      Math.max(min, Math.min(max, snapped)).toFixed(decimalsOf(step))
    );
    if (next !== value) {
      setUncontrolled(next);
      onValueChange?.(next);
    }
  };

  const track = (clientX: number) => {
    const bounds = rect.current;
    if (!bounds) {
      return;
    }
    const offset = clientX - bounds.left;
    if (offset < 0) {
      overflow.set(reduceMotion ? 0 : rubber(offset));
    } else if (offset > bounds.width) {
      overflow.set(reduceMotion ? 0 : rubber(offset - bounds.width));
    } else {
      overflow.set(0);
    }
    const ratio = Math.max(0, Math.min(1, offset / bounds.width));
    set(min + ratio * (max - min));
  };

  const releaseStretch = () => {
    animate(overflow, 0, reduceMotion ? { duration: 0 } : RELEASE);
  };

  const bump = (direction: number) => {
    if (reduceMotion) {
      return;
    }
    animate(overflow, [0, direction * 12, 0], { duration: 0.4 });
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const page = (max - min) / 10;
    const next = {
      ArrowDown: value - step,
      ArrowLeft: value - step,
      ArrowRight: value + step,
      ArrowUp: value + step,
      End: max,
      Home: min,
      PageDown: value - page,
      PageUp: value + page,
    }[event.key];
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    if (next < min && value === min) {
      bump(-1);
    } else if (next > max && value === max) {
      bump(1);
    }
    set(next);
  };

  const percent = ((value - min) / (max - min)) * 100;

  return (
    <div
      data-slot="elastic-slider"
      data-active={active || undefined}
      className={cn("flex w-full items-center gap-3", className)}
      {...props}
    >
      {startIcon && (
        <motion.span
          aria-hidden="true"
          data-slot="elastic-slider-start"
          className="text-muted-foreground/70 flex shrink-0 [&_svg:not([class*='size-'])]:size-3.5"
          style={{ x: startX }}
        >
          {startIcon}
        </motion.span>
      )}
      <motion.div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={formatValue(value)}
        aria-orientation="horizontal"
        data-slot="elastic-slider-track"
        className="group/track focus-visible:ring-ring/50 relative flex h-6 flex-1 cursor-grab touch-none items-center rounded-full outline-none focus-visible:ring-[3px] active:cursor-grabbing"
        style={{ scaleX, scaleY, transformOrigin }}
        onPointerDown={(event) => {
          if (event.button !== 0) {
            return;
          }
          event.currentTarget.setPointerCapture(event.pointerId);
          rect.current = event.currentTarget.getBoundingClientRect();
          setActive(true);
          track(event.clientX);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            track(event.clientX);
          }
        }}
        onPointerUp={() => {
          setActive(false);
          releaseStretch();
        }}
        onPointerCancel={() => {
          setActive(false);
          releaseStretch();
        }}
        onKeyDown={onKeyDown}
      >
        <div
          data-slot="elastic-slider-rail"
          className="bg-foreground/[0.07] relative h-1.5 w-full overflow-hidden rounded-full transition-[height] duration-200 group-hover/track:h-2.5 in-data-[active]:h-2.5 motion-reduce:transition-none"
        >
          <div
            data-slot="elastic-slider-range"
            className="bg-foreground absolute inset-y-0 left-0 rounded-full"
            style={{ width: `${percent}%` }}
          />
        </div>
      </motion.div>
      {endIcon && (
        <motion.span
          aria-hidden="true"
          data-slot="elastic-slider-end"
          className="text-muted-foreground/70 flex shrink-0 [&_svg:not([class*='size-'])]:size-3.5"
          style={{ x: endX }}
        >
          {endIcon}
        </motion.span>
      )}
    </div>
  );
};

export { ElasticSlider };
export type { ElasticSliderProps };
