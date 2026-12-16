"use client";

import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import type { MotionValue } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SPRING = { bounce: 0.1, duration: 0.4, type: "spring" } as const;
const TILT = 22;
const WHEEL_STEP_MS = 70;

interface WheelPickerOption {
  value: string;
  label: string;
}

type WheelPickerProps = Omit<
  React.ComponentProps<"div">,
  "defaultValue" | "onChange"
> & {
  options: (string | WheelPickerOption)[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Height of one row in px. */
  itemHeight?: number;
  /** Rows visible at once; odd numbers keep the selection centred. */
  visibleCount?: number;
};

const WheelPickerItem = ({
  y,
  index,
  itemHeight,
  visibleCount,
  label,
  selected,
  onSelect,
}: {
  y: MotionValue<number>;
  index: number;
  itemHeight: number;
  visibleCount: number;
  label: string;
  selected: boolean;
  onSelect: () => void;
}) => {
  const reach = visibleCount / 2 + 0.5;
  const offset = useTransform(y, (value) => index + value / itemHeight);
  const rotateX = useTransform(offset, (value) =>
    Math.max(-80, Math.min(80, -value * TILT))
  );
  const opacity = useTransform(
    offset,
    (value) => 1 - Math.min(Math.abs(value) / reach, 1) * 0.85
  );

  return (
    <motion.div
      data-slot="wheel-picker-item"
      data-selected={selected || undefined}
      className="text-muted-foreground data-[selected]:text-foreground flex items-center justify-center truncate px-3 text-[15px] tabular-nums transition-colors [backface-visibility:hidden] data-[selected]:font-medium"
      style={{ height: itemHeight, opacity, rotateX }}
      onTap={onSelect}
    >
      {label}
    </motion.div>
  );
};

const WheelPicker = ({
  options,
  value: valueProp,
  defaultValue,
  onValueChange,
  itemHeight = 36,
  visibleCount = 5,
  className,
  style,
  ...props
}: WheelPickerProps) => {
  const items = React.useMemo(
    () =>
      options.map((option) =>
        typeof option === "string" ? { label: option, value: option } : option
      ),
    [options]
  );
  const [uncontrolled, setUncontrolled] = React.useState(
    defaultValue ?? items[0]?.value
  );
  const value = valueProp ?? uncontrolled;
  const index = Math.max(
    0,
    items.findIndex((item) => item.value === value)
  );
  const last = items.length - 1;
  const reduceMotion = useReducedMotion();
  const transition = React.useMemo(
    () => (reduceMotion ? { duration: 0 } : SPRING),
    [reduceMotion]
  );

  const rootRef = React.useRef<HTMLDivElement>(null);
  const dragging = React.useRef(false);
  const y = useMotionValue(-index * itemHeight);

  const commit = React.useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(last, next));
      const nextValue = items[clamped]?.value;
      if (nextValue !== undefined && nextValue !== value) {
        setUncontrolled(nextValue);
        onValueChange?.(nextValue);
      }
      return clamped;
    },
    [items, last, onValueChange, value]
  );

  const settleTo = React.useCallback(
    (next: number) => {
      const clamped = commit(next);
      animate(y, -clamped * itemHeight, transition);
    },
    [commit, itemHeight, transition, y]
  );

  React.useEffect(() => {
    if (!dragging.current) {
      animate(y, -index * itemHeight, transition);
    }
  }, [index, itemHeight, transition, y]);

  React.useEffect(() => {
    const element = rootRef.current;
    if (!element) {
      return;
    }
    let lastStep = 0;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const now = performance.now();
      if (Math.abs(event.deltaY) < 4 || now - lastStep < WHEEL_STEP_MS) {
        return;
      }
      lastStep = now;
      settleTo(Math.round(-y.get() / itemHeight) + Math.sign(event.deltaY));
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [itemHeight, settleTo, y]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const page = Math.max(1, Math.floor(visibleCount / 2));
    const next = {
      ArrowDown: index + 1,
      ArrowUp: index - 1,
      End: last,
      Home: 0,
      PageDown: index + page,
      PageUp: index - page,
    }[event.key];
    if (next !== undefined) {
      event.preventDefault();
      settleTo(next);
    }
  };

  const padding = (itemHeight * (visibleCount - 1)) / 2;

  return (
    <div
      ref={rootRef}
      role="spinbutton"
      tabIndex={0}
      aria-valuemin={0}
      aria-valuemax={last}
      aria-valuenow={index}
      aria-valuetext={items[index]?.label}
      data-slot="wheel-picker"
      className={cn(
        "focus-visible:ring-ring/50 relative overflow-hidden rounded-lg outline-none select-none [--wheel-picker-surface:var(--color-card)] [perspective:700px] focus-visible:ring-[3px]",
        className
      )}
      style={{ ...style, height: itemHeight * visibleCount }}
      onKeyDown={onKeyDown}
      {...props}
    >
      <div
        aria-hidden="true"
        data-slot="wheel-picker-highlight"
        className="bg-foreground/[0.04] pointer-events-none absolute inset-x-1 rounded-lg"
        style={{ height: itemHeight, top: padding }}
      />
      <motion.div
        aria-hidden="true"
        data-slot="wheel-picker-track"
        className="relative cursor-grab touch-none [transform-style:preserve-3d] active:cursor-grabbing"
        style={{ paddingBottom: padding, paddingTop: padding, y }}
        drag="y"
        dragConstraints={{ bottom: 0, top: -last * itemHeight }}
        dragElastic={0.18}
        dragTransition={{
          bounceDamping: 28,
          bounceStiffness: 320,
          modifyTarget: (target) =>
            Math.max(
              -last * itemHeight,
              Math.min(0, Math.round(target / itemHeight) * itemHeight)
            ),
          power: 0.3,
          timeConstant: 200,
        }}
        onDragStart={() => {
          dragging.current = true;
        }}
        onDragTransitionEnd={() => {
          dragging.current = false;
          commit(Math.round(-y.get() / itemHeight));
        }}
      >
        {items.map((item, itemIndex) => (
          <WheelPickerItem
            key={item.value}
            y={y}
            index={itemIndex}
            itemHeight={itemHeight}
            visibleCount={visibleCount}
            label={item.label}
            selected={itemIndex === index}
            onSelect={() => settleTo(itemIndex)}
          />
        ))}
      </motion.div>
      <div
        aria-hidden="true"
        className="from-(--wheel-picker-surface) via-(--wheel-picker-surface)/70 pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b to-transparent"
        style={{ height: padding * 0.6 }}
      />
      <div
        aria-hidden="true"
        className="from-(--wheel-picker-surface) via-(--wheel-picker-surface)/70 pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t to-transparent"
        style={{ height: padding * 0.6 }}
      />
    </div>
  );
};

export { WheelPicker };
export type { WheelPickerOption, WheelPickerProps };
