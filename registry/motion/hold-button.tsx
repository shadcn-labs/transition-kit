"use client";

import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useTransform,
} from "motion/react";
import type { AnimationPlaybackControls, HTMLMotionProps } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SPRING = { bounce: 0.2, duration: 0.4, type: "spring" } as const;

const VARIANTS = {
  default: {
    base: "bg-muted text-foreground",
    fill: "bg-primary text-primary-foreground",
  },
  destructive: {
    base: "bg-destructive/[0.08] text-destructive dark:bg-destructive/20",
    fill: "bg-destructive text-white",
  },
} as const;

type HoldStatus = "idle" | "holding" | "done";

type HoldButtonProps = Omit<HTMLMotionProps<"button">, "children"> & {
  children: React.ReactNode;
  /** Shown once the hold completes. */
  completedChildren?: React.ReactNode;
  /** How long to hold, in ms. */
  holdDuration?: number;
  onComplete?: () => void;
  /** Ms after completing before the button resets; `false` keeps it done. */
  resetAfter?: number | false;
  variant?: keyof typeof VARIANTS;
};

const Label = ({
  status,
  children,
  completedChildren,
}: {
  status: HoldStatus;
  children: React.ReactNode;
  completedChildren: React.ReactNode;
}) => (
  <AnimatePresence initial={false} mode="popLayout">
    <motion.span
      key={status === "done" ? "done" : "idle"}
      className="inline-flex items-center gap-1.5"
      initial={{ filter: "blur(4px)", opacity: 0, y: 10 }}
      animate={{ filter: "blur(0px)", opacity: 1, y: 0 }}
      exit={{ filter: "blur(4px)", opacity: 0, y: -10 }}
    >
      {status === "done" ? completedChildren : children}
    </motion.span>
  </AnimatePresence>
);

const HoldButton = ({
  children,
  completedChildren = "Done",
  holdDuration = 1200,
  onComplete,
  resetAfter = 2000,
  variant = "default",
  className,
  disabled,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
  onPointerCancel,
  onKeyDown,
  onKeyUp,
  onBlur,
  ...props
}: HoldButtonProps) => {
  const [status, setStatus] = React.useState<HoldStatus>("idle");
  const progress = useMotionValue(0);
  const inset = useTransform(progress, (value) => `${(1 - value) * 100}%`);
  const clipPath = useMotionTemplate`inset(0 ${inset} 0 0)`;
  const animation = React.useRef<AnimationPlaybackControls | null>(null);
  const resetTimer = React.useRef(0);
  const styles = VARIANTS[variant];

  const disabledRef = React.useRef(disabled);
  const onCompleteRef = React.useRef(onComplete);
  React.useEffect(() => {
    disabledRef.current = disabled;
    onCompleteRef.current = onComplete;
  }, [disabled, onComplete]);

  React.useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  const complete = () => {
    if (disabledRef.current) {
      setStatus("idle");
      progress.set(0);
      return;
    }
    setStatus("done");
    onCompleteRef.current?.();
    if (resetAfter !== false) {
      resetTimer.current = window.setTimeout(() => {
        setStatus("idle");
        animate(progress, 0, { duration: 0.3 });
      }, resetAfter);
    }
  };

  const start = () => {
    if (disabled || status !== "idle") {
      return;
    }
    setStatus("holding");
    animation.current?.stop();
    progress.set(0);
    animation.current = animate(progress, 1, {
      duration: holdDuration / 1000,
      ease: "linear",
      onComplete: complete,
    });
  };

  const cancel = () => {
    if (status !== "holding") {
      return;
    }
    animation.current?.stop();
    setStatus("idle");
    animation.current = animate(progress, 0, SPRING);
  };

  React.useEffect(() => {
    if (disabled && status === "holding") {
      animation.current?.stop();
      setStatus("idle");
      animation.current = animate(progress, 0, SPRING);
    }
  }, [disabled, progress, status]);

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <motion.button
        type="button"
        data-slot="hold-button"
        data-state={status}
        disabled={disabled}
        className={cn(
          "focus-visible:ring-ring/50 relative inline-flex h-9 touch-none items-center justify-center overflow-hidden rounded-lg px-3.5 text-sm font-medium whitespace-nowrap outline-none select-none focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
          styles.base,
          className
        )}
        animate={{ scale: status === "holding" ? 0.96 : 1 }}
        onPointerDown={(event) => {
          onPointerDown?.(event);
          if (event.button === 0) {
            event.currentTarget.setPointerCapture(event.pointerId);
            start();
          }
        }}
        onPointerUp={(event) => {
          onPointerUp?.(event);
          cancel();
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          cancel();
        }}
        onPointerCancel={(event) => {
          onPointerCancel?.(event);
          cancel();
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if ((event.key === " " || event.key === "Enter") && !event.repeat) {
            event.preventDefault();
            start();
          }
        }}
        onKeyUp={(event) => {
          onKeyUp?.(event);
          if (event.key === " " || event.key === "Enter") {
            cancel();
          }
        }}
        onBlur={(event) => {
          onBlur?.(event);
          cancel();
        }}
        {...props}
      >
        <Label status={status} completedChildren={completedChildren}>
          {children}
        </Label>
        <motion.span
          aria-hidden="true"
          data-slot="hold-button-fill"
          className={cn(
            "absolute inset-0 flex items-center justify-center px-3.5",
            styles.fill
          )}
          style={{ clipPath }}
        >
          <Label status={status} completedChildren={completedChildren}>
            {children}
          </Label>
        </motion.span>
        <span aria-live="polite" className="sr-only">
          {status === "done" ? "Confirmed" : ""}
        </span>
      </motion.button>
    </MotionConfig>
  );
};

export { HoldButton };
export type { HoldButtonProps };
