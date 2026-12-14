"use client";

import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SPRING = { bounce: 0.2, duration: 0.45, type: "spring" } as const;
const INDICATOR_SIZE = 30;

type PullToRefreshProps = React.ComponentProps<"div"> & {
  /** Runs when the user pulls past the threshold and lets go. The indicator spins until it settles. */
  onRefresh: () => unknown;
  /** Pull distance in px that arms a refresh. */
  threshold?: number;
};

const PullToRefresh = ({
  onRefresh,
  threshold = 72,
  className,
  children,
  ref,
  ...props
}: PullToRefreshProps) => {
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const setRefs = React.useCallback(
    (node: HTMLDivElement | null) => {
      scrollRef.current = node;
      if (typeof ref === "function") {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    [ref]
  );
  const onRefreshRef = React.useRef(onRefresh);
  React.useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);
  const reduceMotion = useReducedMotion();
  const transition = React.useMemo(
    () => (reduceMotion ? { duration: 0 } : SPRING),
    [reduceMotion]
  );
  const [refreshing, setRefreshing] = React.useState(false);
  const [armed, setArmed] = React.useState(false);

  const pull = useMotionValue(0);
  const progress = useTransform(pull, [0, threshold], [0, 1], { clamp: true });
  const indicatorY = useTransform(pull, (value) =>
    Math.max(value / 2 - INDICATOR_SIZE / 2, 4 - INDICATOR_SIZE)
  );
  const opacity = useTransform(pull, [8, threshold * 0.5], [0, 1], {
    clamp: true,
  });
  const rotate = useTransform(pull, [0, threshold * 2], [-90, 270]);

  useMotionValueEvent(pull, "change", (value) => {
    const next = value >= threshold;
    setArmed((current) => (current === next ? current : next));
  });

  React.useEffect(() => {
    const element = scrollRef.current;
    if (!element) {
      return;
    }
    let start: number | null = null;
    let busy = false;
    const max = threshold * 2;
    const resist = (distance: number) => max * (1 - Math.exp(-distance / max));

    const refresh = async () => {
      busy = true;
      setRefreshing(true);
      animate(pull, threshold * 0.75, transition);
      try {
        await onRefreshRef.current();
      } finally {
        busy = false;
        setRefreshing(false);
        animate(pull, 0, transition);
      }
    };
    const begin = (clientY: number) => {
      if (!busy && element.scrollTop <= 0) {
        start = clientY;
      }
    };
    const move = (clientY: number, event: Event) => {
      if (start === null) {
        return;
      }
      const distance = clientY - start;
      if (distance <= 0) {
        pull.set(0);
        return;
      }
      if (event.cancelable) {
        event.preventDefault();
      }
      document.getSelection()?.removeAllRanges();
      pull.set(resist(distance));
    };
    const end = () => {
      if (start === null) {
        return;
      }
      start = null;
      if (pull.get() >= threshold) {
        void refresh();
      } else {
        animate(pull, 0, transition);
      }
    };

    const onTouchStart = (event: TouchEvent) => begin(event.touches[0].clientY);
    const onTouchMove = (event: TouchEvent) =>
      move(event.touches[0].clientY, event);
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button === 0) {
        begin(event.clientY);
      }
    };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "mouse") {
        move(event.clientY, event);
      }
    };

    element.addEventListener("touchstart", onTouchStart, { passive: true });
    element.addEventListener("touchmove", onTouchMove, { passive: false });
    element.addEventListener("touchend", end);
    element.addEventListener("touchcancel", end);
    element.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", end);
    return () => {
      element.removeEventListener("touchstart", onTouchStart);
      element.removeEventListener("touchmove", onTouchMove);
      element.removeEventListener("touchend", end);
      element.removeEventListener("touchcancel", end);
      element.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", end);
    };
  }, [pull, threshold, transition]);

  return (
    <div
      ref={setRefs}
      data-slot="pull-to-refresh"
      data-state={refreshing ? "refreshing" : "idle"}
      aria-busy={refreshing}
      className={cn("relative overflow-y-auto overscroll-y-contain", className)}
      {...props}
    >
      <motion.div
        aria-hidden="true"
        data-slot="pull-to-refresh-indicator"
        className="bg-card text-foreground/70 pointer-events-none absolute top-0 left-1/2 z-10 flex items-center justify-center rounded-full shadow-[0_1px_2px_rgb(0_0_0/0.06),0_4px_12px_-6px_rgb(0_0_0/0.2)] ring-1 ring-foreground/[0.06]"
        style={{
          height: INDICATOR_SIZE,
          opacity,
          width: INDICATOR_SIZE,
          x: "-50%",
          y: indicatorY,
        }}
        animate={{ scale: armed || refreshing ? 1 : 0.82 }}
        transition={transition}
      >
        <motion.svg
          viewBox="0 0 24 24"
          className="size-3.5"
          style={refreshing ? undefined : { rotate }}
          animate={refreshing ? { rotate: [0, 360] } : undefined}
          transition={
            refreshing
              ? { duration: 0.8, ease: "linear", repeat: Infinity }
              : undefined
          }
        >
          <motion.circle
            cx="12"
            cy="12"
            r="9"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            style={{ pathLength: refreshing ? 0.7 : progress }}
          />
        </motion.svg>
      </motion.div>
      <motion.div data-slot="pull-to-refresh-content" style={{ y: pull }}>
        {children}
      </motion.div>
      <span aria-live="polite" className="sr-only">
        {refreshing ? "Refreshing" : ""}
      </span>
    </div>
  );
};

export { PullToRefresh };
export type { PullToRefreshProps };
