"use client";

import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import type { MotionValue } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SPRING = { damping: 28, mass: 0.4, stiffness: 300 } as const;

interface MagnifyDockItem {
  value: string;
  label: string;
  icon: React.ReactNode;
  className?: string;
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

interface DockFrame {
  sizes: number[];
  offsets: number[];
  spread: number;
}

const measureFrame = (
  pointer: number,
  strength: number,
  centers: number[],
  baseSize: number,
  magnifiedSize: number,
  distance: number
): DockFrame => {
  const growth = centers.map((center) => {
    const d = Math.abs(pointer - center);
    if (strength <= 0 || d >= distance) {
      return 0;
    }
    const falloff = (1 + Math.cos((Math.PI * d) / distance)) / 2;
    return (magnifiedSize - baseSize) * falloff * strength;
  });
  const offsets = growth.map((_, i) => {
    let offset = 0;
    for (let j = 0; j < growth.length; j += 1) {
      if (j < i) {
        offset += growth[j] / 2;
      } else if (j > i) {
        offset -= growth[j] / 2;
      }
    }
    return offset;
  });
  const total = growth.reduce((sum, g) => sum + g, 0);
  return {
    offsets,
    sizes: growth.map((g) => baseSize + g),
    spread: total / 2,
  };
};

interface DockItemProps {
  item: MagnifyDockItem;
  index: number;
  frame: MotionValue<DockFrame>;
  baseSize: number;
  active: boolean;
  tabbable: boolean;
  hovered: boolean;
  hop: number;
  reducedMotion: boolean;
  slotRef: (node: HTMLDivElement | null) => void;
  buttonRef: (node: HTMLButtonElement | null) => void;
  onSelect: () => void;
  onHover: (hovered: boolean) => void;
  onFocusItem: () => void;
  onBlurItem: () => void;
  onKeyDown: (event: React.KeyboardEvent) => void;
}

const DockItem = ({
  item,
  index,
  frame,
  baseSize,
  active,
  tabbable,
  hovered,
  hop,
  reducedMotion,
  slotRef,
  buttonRef,
  onSelect,
  onHover,
  onFocusItem,
  onBlurItem,
  onKeyDown,
}: DockItemProps) => {
  const size = useTransform(frame, (f) => f.sizes[index] ?? baseSize);
  const x = useTransform(frame, (f) => f.offsets[index] ?? 0);
  const y = useMotionValue(0);
  const lift = useTransform(() => baseSize - size.get() + y.get());

  React.useEffect(() => {
    if (hop === 0 || reducedMotion) {
      return;
    }
    const height = baseSize * 0.4;
    const controls = animate(y, [0, -height, 0, -height * 0.35, 0], {
      duration: 0.85,
      ease: ["easeOut", "easeIn", "easeOut", "easeIn"],
      times: [0, 0.32, 0.64, 0.82, 1],
    });
    return () => controls.stop();
  }, [hop, baseSize, reducedMotion, y]);

  return (
    <motion.div
      ref={slotRef}
      data-slot="magnify-dock-item"
      style={{ height: baseSize, width: baseSize, x }}
      className="relative z-10 flex shrink-0 items-end justify-center"
    >
      <AnimatePresence>
        {hovered && (
          <motion.span
            role="tooltip"
            data-slot="magnify-dock-tooltip"
            style={{ y: lift }}
            className="pointer-events-none absolute bottom-full z-20 mb-3 whitespace-nowrap"
          >
            <motion.span
              initial={{ filter: "blur(2px)", opacity: 0, y: 4 }}
              animate={{ filter: "blur(0px)", opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.1 }, y: 2 }}
              className="block rounded-md border border-border/60 bg-popover px-2 py-1 text-xs font-medium text-popover-foreground shadow-[0_4px_12px_-4px_rgb(0_0_0/0.2)] dark:border-white/[0.08]"
            >
              {item.label}
            </motion.span>
          </motion.span>
        )}
      </AnimatePresence>

      <motion.button
        ref={buttonRef}
        type="button"
        aria-label={item.label}
        aria-pressed={active}
        tabIndex={tabbable ? 0 : -1}
        data-slot="magnify-dock-button"
        data-state={active ? "active" : "inactive"}
        style={{ height: size, width: size, y }}
        onPointerEnter={(event) => {
          if (event.pointerType !== "touch") {
            onHover(true);
          }
        }}
        onPointerLeave={() => onHover(false)}
        onFocus={onFocusItem}
        onBlur={onBlurItem}
        onClick={() => {
          item.onClick?.();
          onSelect();
        }}
        onKeyDown={onKeyDown}
        className={cn(
          "relative flex shrink-0 items-center justify-center rounded-[26%] border border-border/60 bg-card text-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_2px_6px_-2px_rgb(0_0_0/0.25)] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:border-white/[0.08] [&_svg]:pointer-events-none [&_svg]:size-[46%] [&_svg]:shrink-0",
          item.className
        )}
      >
        {item.icon}
      </motion.button>

      <span
        aria-hidden="true"
        data-slot="magnify-dock-dot"
        className={cn(
          "absolute -bottom-[7px] size-1 rounded-full bg-foreground/70 transition-opacity",
          active
            ? "opacity-100 delay-500 duration-300"
            : "opacity-0 duration-150"
        )}
      />
    </motion.div>
  );
};

const MagnifyDock = ({
  items,
  value: valueProp,
  defaultValue,
  onValueChange,
  baseSize = 44,
  magnifiedSize = 72,
  distance = 140,
  className,
  onPointerMove,
  onPointerLeave,
  ...props
}: MagnifyDockProps) => {
  const reducedMotion = Boolean(useReducedMotion());
  const [uncontrolled, setUncontrolled] = React.useState(
    defaultValue ?? items[0]?.value
  );
  const value = valueProp ?? uncontrolled;
  const [focusValue, setFocusValue] = React.useState(value);
  const focusIndex =
    [focusValue, value]
      .map((target) => items.findIndex((item) => item.value === target))
      .find((index) => index !== -1) ?? 0;
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null);
  const [focusedIndex, setFocusedIndex] = React.useState<number | null>(null);
  const [hops, setHops] = React.useState<Record<string, number>>({});

  const rootRef = React.useRef<HTMLDivElement>(null);
  const slotRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const buttonRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const centers = React.useRef<number[]>([]);
  const valueRef = React.useRef(value);
  const pointerInside = React.useRef(false);
  const focusVisibleIndex = React.useRef<number | null>(null);
  React.useEffect(() => {
    valueRef.current = value;
  }, [value]);

  const strengthTarget = useMotionValue(0);
  const pointer = useMotionValue(0);
  const strength = useSpring(strengthTarget, SPRING);

  const measure = React.useCallback(() => {
    centers.current = slotRefs.current
      .slice(0, items.length)
      .map((slot) => (slot ? slot.offsetLeft + slot.offsetWidth / 2 : 0));
  }, [items.length]);

  React.useLayoutEffect(() => {
    measure();
    const root = rootRef.current;
    if (!root) {
      return;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, [measure]);

  const frame = useTransform(() =>
    measureFrame(
      pointer.get(),
      strength.get(),
      centers.current,
      baseSize,
      magnifiedSize,
      distance
    )
  );
  const shellInset = useTransform(frame, (f) => -f.spread);

  const glide = React.useRef<ReturnType<typeof animate> | null>(null);

  const magnifyAt = (x: number, smooth = false) => {
    if (reducedMotion) {
      return;
    }
    glide.current?.stop();
    if (smooth && strength.get() >= 0.02) {
      glide.current = animate(pointer, x, SPRING);
    } else {
      pointer.set(x);
    }
    strengthTarget.set(1);
  };

  const release = () => strengthTarget.set(0);

  const releaseUnlessFocused = () => {
    const index = focusVisibleIndex.current;
    if (index === null) {
      release();
      return;
    }
    magnifyAt(centers.current[index] ?? 0, true);
  };

  const select = (index: number) => {
    const next = items[index]?.value;
    setFocusValue(next);
    const current = valueProp ?? valueRef.current;
    if (next === undefined || next === current) {
      return;
    }
    setHops((hopsState) => ({
      ...hopsState,
      [next]: (hopsState[next] ?? 0) + 1,
    }));
    if (valueProp === undefined) {
      valueRef.current = next;
      setUncontrolled(next);
    }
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
    setFocusValue(items[target]?.value);
    buttonRefs.current[target]?.focus();
  };

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <div
        ref={rootRef}
        role="toolbar"
        aria-orientation="horizontal"
        data-slot="magnify-dock"
        onPointerMove={(event) => {
          onPointerMove?.(event);
          if (event.pointerType === "touch") {
            pointerInside.current = false;
            focusVisibleIndex.current = null;
            setFocusedIndex(null);
            release();
            return;
          }
          pointerInside.current = true;
          const rect = event.currentTarget.getBoundingClientRect();
          magnifyAt(event.clientX - rect.left);
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          pointerInside.current = false;
          setHoveredIndex(null);
          releaseUnlessFocused();
        }}
        className={cn(
          "relative isolate inline-flex items-end gap-2 px-2 pt-2 pb-3",
          className
        )}
        {...props}
      >
        <motion.div
          aria-hidden="true"
          data-slot="magnify-dock-shell"
          style={{ left: shellInset, right: shellInset }}
          className="absolute inset-y-0 z-0 rounded-[20px] border border-border/60 bg-muted shadow-[0_10px_30px_-12px_rgb(0_0_0/0.25)] dark:border-white/[0.08] dark:bg-card"
        />
        {items.map((item, index) => (
          <DockItem
            key={item.value}
            item={item}
            index={index}
            frame={frame}
            baseSize={baseSize}
            active={item.value === value}
            tabbable={index === focusIndex}
            hovered={
              hoveredIndex === null
                ? focusedIndex === index
                : hoveredIndex === index
            }
            hop={hops[item.value] ?? 0}
            reducedMotion={reducedMotion}
            slotRef={(node) => {
              slotRefs.current[index] = node;
            }}
            buttonRef={(node) => {
              buttonRefs.current[index] = node;
            }}
            onSelect={() => select(index)}
            onHover={(isHovered) => {
              if (isHovered) {
                setHoveredIndex(index);
                return;
              }
              setHoveredIndex((current) =>
                current === index ? null : current
              );
            }}
            onFocusItem={() => {
              setFocusValue(item.value);
              const node = buttonRefs.current[index];
              if (node?.matches(":focus-visible")) {
                focusVisibleIndex.current = index;
                setFocusedIndex(index);
                if (!pointerInside.current) {
                  magnifyAt(centers.current[index] ?? 0, true);
                }
              }
            }}
            onBlurItem={() => {
              if (focusVisibleIndex.current === index) {
                focusVisibleIndex.current = null;
              }
              setFocusedIndex((current) =>
                current === index ? null : current
              );
              if (!pointerInside.current) {
                release();
              }
            }}
            onKeyDown={(event) => handleKeyDown(event, index)}
          />
        ))}
      </div>
    </MotionConfig>
  );
};

export { MagnifyDock };
export type { MagnifyDockItem, MagnifyDockProps };
