"use client";

import {
  animate,
  motion,
  useIsPresent,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from "motion/react";
import type { PanInfo } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SPRING = { bounce: 0.15, duration: 0.45, type: "spring" } as const;
const COMMIT_RATIO = 0.6;

const VARIANTS = {
  default: "bg-foreground text-background",
  destructive: "bg-destructive text-white",
  secondary: "bg-foreground/[0.07] text-foreground",
} as const;

interface SwipeAction {
  label: string;
  icon: React.ReactNode;
  onSelect: () => void;
  variant?: keyof typeof VARIANTS;
}

type SwipeActionsProps = React.ComponentProps<"div"> & {
  /** Revealed from the right, in order; the last one runs on a full swipe. */
  actions: SwipeAction[];
  /** Width of each action in px when the row rests open. */
  actionWidth?: number;
  /** Run the last action when the row is swiped most of the way across. */
  fullSwipe?: boolean;
};

const SwipeActions = ({
  actions,
  actionWidth = 76,
  fullSwipe = true,
  className,
  children,
  onBlur,
  ...props
}: SwipeActionsProps) => {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const transition = React.useMemo(
    () => (reduceMotion ? { duration: 0 } : SPRING),
    [reduceMotion]
  );
  const isPresent = useIsPresent();
  const presentRef = React.useRef(isPresent);
  React.useEffect(() => {
    presentRef.current = isPresent;
  }, [isPresent]);

  const reveal = actions.length * actionWidth;
  const x = useMotionValue(0);
  const width = useTransform(x, (value) => Math.max(-value, 0));
  const iconScale = useTransform(x, [0, -reveal * 0.8], [0.5, 1], {
    clamp: true,
  });
  const iconOpacity = useTransform(x, [0, -reveal * 0.6], [0, 1], {
    clamp: true,
  });
  const [open, setOpen] = React.useState(false);
  const [armed, setArmed] = React.useState(false);

  const commitDistance = () =>
    Math.max(
      (rootRef.current?.offsetWidth ?? 0) * COMMIT_RATIO,
      reveal + actionWidth
    );

  useMotionValueEvent(x, "change", (value) => {
    const next = fullSwipe && -value > commitDistance();
    setArmed((current) => (current === next ? current : next));
  });

  const settle = React.useCallback(
    (to: number) => {
      animate(x, to, transition);
      setOpen(to !== 0);
    },
    [transition, x]
  );

  React.useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        settle(0);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, settle]);

  const run = (action: SwipeAction) => {
    action.onSelect();
    window.setTimeout(() => {
      if (presentRef.current) {
        settle(0);
      }
    }, 60);
  };

  const commit = async () => {
    const action = actions.at(-1);
    if (!action) {
      return;
    }
    await animate(x, -(rootRef.current?.offsetWidth ?? reveal), {
      ...transition,
      bounce: 0,
    });
    run(action);
  };

  const onDragEnd = (event: PointerEvent, info: PanInfo) => {
    if (event.type === "pointercancel") {
      settle(0);
      return;
    }
    if (armed) {
      void commit();
      return;
    }
    const projected = x.get() + info.velocity.x * 0.15;
    settle(projected < -reveal / 2 ? -reveal : 0);
  };

  return (
    <div
      ref={rootRef}
      data-slot="swipe-actions"
      data-state={open ? "open" : "closed"}
      className={cn("relative isolate overflow-hidden", className)}
      onBlur={(event) => {
        onBlur?.(event);
        if (!event.currentTarget.contains(event.relatedTarget as Node)) {
          settle(0);
        }
      }}
      {...props}
    >
      <motion.div
        data-slot="swipe-actions-actions"
        className="absolute inset-y-0 right-0 flex overflow-hidden"
        style={{ width }}
      >
        {actions.map((action, index) => {
          const grows = armed && index === actions.length - 1;
          return (
            <motion.button
              key={action.label}
              type="button"
              data-slot="swipe-actions-action"
              className={cn(
                "focus-visible:ring-ring/50 flex min-w-0 basis-0 flex-col items-center justify-center gap-1 overflow-hidden text-[11px] font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-inset [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
                VARIANTS[action.variant ?? "default"]
              )}
              initial={false}
              animate={{ flexGrow: grows ? actions.length * 6 : 1 }}
              transition={transition}
              onFocus={() => settle(-reveal)}
              onClick={() => run(action)}
            >
              <motion.span
                className="flex flex-col items-center gap-1 whitespace-nowrap"
                style={{ opacity: iconOpacity, scale: iconScale }}
              >
                {action.icon}
                {action.label}
              </motion.span>
            </motion.button>
          );
        })}
      </motion.div>
      <motion.div
        data-slot="swipe-actions-content"
        className="bg-card relative touch-pan-y"
        style={{ x }}
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: -reveal, right: 0 }}
        dragElastic={{ left: fullSwipe ? 0.85 : 0.1, right: 0.04 }}
        dragMomentum={false}
        onDragEnd={onDragEnd}
        onClickCapture={(event) => {
          if (open) {
            event.preventDefault();
            event.stopPropagation();
            settle(0);
          }
        }}
      >
        {children}
      </motion.div>
    </div>
  );
};

export { SwipeActions };
export type { SwipeAction, SwipeActionsProps };
