"use client";

import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValue,
  useTransform,
} from "motion/react";
import type { PanInfo } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

type SwipeDirection = "left" | "right";

const SPRING = { bounce: 0.25, duration: 0.5, type: "spring" } as const;
const SWIPE_DISTANCE = 110;
const SWIPE_VELOCITY = 600;
const DEPTH_SCALE = 0.06;
const DEPTH_OFFSET = 14;

const exitVariant = (direction: SwipeDirection) => ({
  opacity: 0,
  rotate: direction === "right" ? 24 : -24,
  transition: { duration: 0.35, ease: [0.32, 0.72, 0, 1] as const },
  x: direction === "right" ? 420 : -420,
});

const depthStyle = (depth: number) => ({
  opacity: 1,
  scale: 1 - depth * DEPTH_SCALE,
  y: depth * DEPTH_OFFSET,
});

interface SwipeDeckCardProps {
  depth: number;
  draggable: boolean;
  onSwipe: (direction: SwipeDirection) => void;
  children: React.ReactNode;
}

const SwipeDeckCard = ({
  depth,
  draggable,
  onSwipe,
  children,
}: SwipeDeckCardProps) => {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-240, 240], [-16, 16]);

  const onDragEnd = (_: PointerEvent, info: PanInfo) => {
    const { offset, velocity } = info;
    if (offset.x > SWIPE_DISTANCE || velocity.x > SWIPE_VELOCITY) {
      onSwipe("right");
    } else if (offset.x < -SWIPE_DISTANCE || velocity.x < -SWIPE_VELOCITY) {
      onSwipe("left");
    }
  };

  return (
    <motion.div
      data-slot="swipe-deck-card"
      data-depth={depth}
      aria-hidden={depth > 0 || undefined}
      className={cn(
        "absolute inset-0 touch-pan-y select-none",
        draggable && "cursor-grab active:cursor-grabbing"
      )}
      style={{ rotate, x, zIndex: 100 - depth }}
      variants={{ exit: exitVariant }}
      initial={{ ...depthStyle(depth + 1), opacity: 0 }}
      animate={depthStyle(depth)}
      exit="exit"
      drag={draggable ? "x" : false}
      dragSnapToOrigin
      dragElastic={0.9}
      onDragEnd={draggable ? onDragEnd : undefined}
    >
      {children}
    </motion.div>
  );
};

type SwipeDeckProps<T> = Omit<React.ComponentProps<"div">, "children"> & {
  items: T[];
  getKey: (item: T) => React.Key;
  renderItem: (item: T) => React.ReactNode;
  onSwipe?: (item: T, direction: SwipeDirection) => void;
  /** Rendered in place of the deck once every card is gone. */
  empty?: React.ReactNode;
  /** Rendered below the deck, with a function that swipes the top card. */
  renderActions?: (
    swipe: (direction: SwipeDirection) => void,
    current: T | undefined
  ) => React.ReactNode;
  /** Cards visible in the stack at once. */
  visible?: number;
};

const SwipeDeck = <T,>({
  items,
  getKey,
  renderItem,
  onSwipe,
  empty,
  renderActions,
  visible = 3,
  className,
  ...props
}: SwipeDeckProps<T>) => {
  const [index, setIndex] = React.useState(0);
  const [direction, setDirection] = React.useState<SwipeDirection>("right");
  const firstKey = items.length > 0 ? getKey(items[0]) : undefined;

  const [previousFirstKey, setPreviousFirstKey] = React.useState(firstKey);
  if (firstKey !== previousFirstKey) {
    setPreviousFirstKey(firstKey);
    setIndex(0);
  }

  const current = items[index] as T | undefined;
  const stack = items.slice(index, index + visible);

  const swipe = (to: SwipeDirection) => {
    if (current === undefined) {
      return;
    }
    setDirection(to);
    setIndex((value) => value + 1);
    onSwipe?.(current, to);
  };

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <div
        data-slot="swipe-deck"
        className={cn("flex flex-col items-center gap-5", className)}
        {...props}
      >
        <div
          role="group"
          aria-roledescription="card deck"
          aria-label={`${Math.max(items.length - index, 0)} cards left. Use the left and right arrow keys to swipe.`}
          tabIndex={0}
          data-slot="swipe-deck-stack"
          className="focus-visible:ring-ring/50 relative isolate aspect-[3/4] w-full rounded-2xl outline-none focus-visible:ring-[3px]"
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              swipe(event.key === "ArrowLeft" ? "left" : "right");
            }
          }}
        >
          <AnimatePresence custom={direction}>
            {stack.map((item, depth) => (
              <SwipeDeckCard
                key={getKey(item)}
                depth={depth}
                draggable={depth === 0}
                onSwipe={swipe}
              >
                {renderItem(item)}
              </SwipeDeckCard>
            ))}
          </AnimatePresence>
          {current === undefined && (
            <motion.div
              data-slot="swipe-deck-empty"
              className="absolute inset-0 flex items-center justify-center"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              {empty}
            </motion.div>
          )}
        </div>
        {renderActions?.(swipe, current)}
      </div>
    </MotionConfig>
  );
};

export { SwipeDeck };
export type { SwipeDeckProps, SwipeDirection };
