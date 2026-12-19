"use client";

import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import type { MotionValue } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const MAGNIFY_SPRING = { damping: 16, mass: 0.12, stiffness: 220 } as const;
const TOOLTIP_SPRING = { bounce: 0, duration: 0.22, type: "spring" } as const;

interface MagnifyDockItem {
  value: string;
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
}

type MagnifyDockProps = Omit<
  React.ComponentProps<"div">,
  "defaultValue" | "onChange"
> & {
  items: MagnifyDockItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  baseSize?: number;
  magnifiedSize?: number;
  distance?: number;
};

interface DockButtonProps {
  item: MagnifyDockItem;
  index: number;
  active: boolean;
  selected: boolean;
  mouseX: MotionValue<number>;
  baseSize: number;
  magnifiedSize: number;
  distance: number;
  disabledMagnify: boolean;
  buttonRef: (node: HTMLButtonElement | null) => void;
  onSelect: () => void;
  onFocusIndex: (node: HTMLButtonElement | null) => void;
  onBlurReset: () => void;
  onKeyDown: (event: React.KeyboardEvent, index: number) => void;
}

const DockButton = ({
  item,
  index,
  active,
  selected,
  mouseX,
  baseSize,
  magnifiedSize,
  distance,
  disabledMagnify,
  buttonRef,
  onSelect,
  onFocusIndex,
  onBlurReset,
  onKeyDown,
}: DockButtonProps) => {
  const localRef = React.useRef<HTMLButtonElement | null>(null);
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);

  const delta = useTransform(mouseX, (val) => {
    if (disabledMagnify || !Number.isFinite(val)) {
      return distance + 1;
    }
    const rect = localRef.current?.getBoundingClientRect();
    if (!rect) {
      return distance + 1;
    }
    return val - (rect.left + rect.width / 2);
  });

  const targetSize = useTransform(
    delta,
    [-distance, 0, distance],
    [baseSize, disabledMagnify ? baseSize : magnifiedSize, baseSize]
  );
  const size = useSpring(targetSize, MAGNIFY_SPRING);

  const iconScale = useTransform(
    size,
    [baseSize, magnifiedSize],
    [1, disabledMagnify ? 1 : magnifiedSize / baseSize]
  );
  const liftY = useTransform(
    size,
    [baseSize, magnifiedSize],
    [0, disabledMagnify ? 0 : -(magnifiedSize - baseSize) * 0.35]
  );

  const showTooltip = hovered || focused;

  return (
    <div
      data-slot="magnify-dock-item"
      className="relative flex flex-col items-center"
    >
      <AnimatePresence>
        {showTooltip && (
          <motion.span
            role="tooltip"
            data-slot="magnify-dock-tooltip"
            initial={{ opacity: 0, scale: 0.92, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 2 }}
            transition={TOOLTIP_SPRING}
            className="bg-popover text-popover-foreground border-border/70 pointer-events-none absolute -top-9 z-20 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium shadow-sm"
          >
            {item.label}
          </motion.span>
        )}
      </AnimatePresence>

      <motion.button
        ref={(node) => {
          localRef.current = node;
          buttonRef(node);
        }}
        type="button"
        aria-label={item.label}
        aria-pressed={active}
        tabIndex={selected ? 0 : -1}
        data-slot="magnify-dock-button"
        data-state={active ? "active" : "inactive"}
        style={{ height: size, width: size, y: liftY }}
        onPointerEnter={(event) => {
          if (event.pointerType !== "touch") {
            setHovered(true);
          }
        }}
        onPointerLeave={() => setHovered(false)}
        onFocus={() => {
          setFocused(true);
          onFocusIndex(localRef.current);
        }}
        onBlur={() => {
          setFocused(false);
          onBlurReset();
        }}
        onClick={() => {
          item.onClick?.();
          onSelect();
        }}
        onKeyDown={(event) => onKeyDown(event, index)}
        className={cn(
          "bg-card text-foreground border-border/70 focus-visible:ring-ring/50 relative flex shrink-0 items-center justify-center rounded-xl border shadow-xs outline-none transition-colors focus-visible:ring-[3px] dark:border-white/[0.08] dark:bg-neutral-900"
        )}
      >
        <motion.span
          aria-hidden="true"
          style={{ scale: iconScale }}
          className="flex items-center justify-center [&_svg]:pointer-events-none [&_svg]:size-5"
        >
          {item.icon}
        </motion.span>
      </motion.button>

      <span
        aria-hidden="true"
        data-slot="magnify-dock-dot"
        className={cn(
          "bg-foreground mt-1.5 size-1 rounded-full transition-opacity duration-200",
          active ? "opacity-80" : "opacity-0"
        )}
      />
    </div>
  );
};

const MagnifyDock = ({
  items,
  value: valueProp,
  defaultValue,
  onValueChange,
  baseSize = 44,
  magnifiedSize = 68,
  distance = 140,
  className,
  ...props
}: MagnifyDockProps) => {
  const reducedMotion = useReducedMotion();
  const mouseX = useMotionValue(Number.POSITIVE_INFINITY);
  const [uncontrolled, setUncontrolled] = React.useState(
    defaultValue ?? items[0]?.value
  );
  const [focusIndex, setFocusIndex] = React.useState(0);
  const [isTouch, setIsTouch] = React.useState(false);
  const buttonRefs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const value = valueProp ?? uncontrolled;
  const disabledMagnify = Boolean(reducedMotion) || isTouch;

  const select = (next: string) => {
    setUncontrolled(next);
    onValueChange?.(next);
  };

  const handleKeyDown = (event: React.KeyboardEvent, index: number) => {
    const last = items.length - 1;
    const target = {
      ArrowLeft: index === 0 ? last : index - 1,
      ArrowRight: index === last ? 0 : index + 1,
      End: last,
      Home: 0,
    }[event.key];
    if (target === undefined) {
      return;
    }
    event.preventDefault();
    setFocusIndex(target);
    buttonRefs.current[target]?.focus();
  };

  const focusMagnify = (node: HTMLButtonElement | null) => {
    if (disabledMagnify || !node) {
      return;
    }
    const rect = node.getBoundingClientRect();
    mouseX.set(rect.left + rect.width / 2);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        role="toolbar"
        aria-orientation="horizontal"
        data-slot="magnify-dock"
        onPointerMove={(event) => {
          if (event.pointerType === "touch") {
            setIsTouch(true);
            mouseX.set(Number.POSITIVE_INFINITY);
            return;
          }
          setIsTouch(false);
          mouseX.set(event.clientX);
        }}
        onPointerLeave={() => {
          mouseX.set(Number.POSITIVE_INFINITY);
        }}
        className={cn(
          "border-border/60 bg-muted/70 inline-flex items-end gap-2 rounded-2xl border px-3 pt-2.5 pb-1.5 backdrop-blur-md dark:border-white/[0.08] dark:bg-white/[0.04]",
          className
        )}
        {...props}
      >
        {items.map((item, index) => {
          const isActive = item.active ?? item.value === value;
          return (
            <DockButton
              key={item.value}
              item={item}
              index={index}
              active={isActive}
              selected={index === focusIndex}
              mouseX={mouseX}
              baseSize={baseSize}
              magnifiedSize={magnifiedSize}
              distance={distance}
              disabledMagnify={disabledMagnify}
              buttonRef={(node) => {
                buttonRefs.current[index] = node;
              }}
              onSelect={() => {
                setFocusIndex(index);
                select(item.value);
              }}
              onFocusIndex={focusMagnify}
              onBlurReset={() => {
                mouseX.set(Number.POSITIVE_INFINITY);
              }}
              onKeyDown={handleKeyDown}
            />
          );
        })}
      </div>
    </MotionConfig>
  );
};

export { MagnifyDock };
export type { MagnifyDockItem, MagnifyDockProps };
