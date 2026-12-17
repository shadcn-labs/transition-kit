"use client";

import { PauseIcon, PlayIcon } from "lucide-react";
import {
  animate,
  MotionConfig,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import type { AnimationPlaybackControls, MotionValue } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const GLIDE = { bounce: 0.16, duration: 0.85, type: "spring" } as const;
const GAP_RATIO = 0.45;
const stepFor = (width: number) => width * (1 + GAP_RATIO);
const MAX_PARALLAX_OFFSET = 1.5;
const DEG = Math.PI / 180;
const ARC_TOP = 12;

const arcRadius = (step: number, arc: number) =>
  arc > 0 ? step / (2 * Math.sin((arc * DEG) / 2)) : 0;

const arcDrop = (step: number, arc: number, offset: number) =>
  arc > 0 ? arcRadius(step, arc) * (1 - Math.cos(offset * arc * DEG)) : 0;

const trackPadding = (step: number, arc: number) =>
  arc > 0
    ? { paddingBottom: arcDrop(step, arc, 1.6), paddingTop: ARC_TOP }
    : undefined;

const wrapOffset = (value: number, count: number) => {
  const half = count / 2;
  return ((((value + half) % count) + count) % count) - half;
};

const wrapIndex = (value: number, count: number) =>
  ((value % count) + count) % count;

interface ParallaxCarouselItem {
  id: string;
  src: string;
  alt: string;
  title?: React.ReactNode;
  meta?: React.ReactNode;
}

type ParallaxCarouselProps = Omit<
  React.ComponentProps<"div">,
  "defaultValue" | "onChange"
> & {
  items: ParallaxCarouselItem[];
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** Milliseconds each card stays in front, or `false` to never advance on its own. */
  autoplay?: number | false;
  /** How far each photo drifts against its card, from 0 (none) to 1. */
  parallax?: number;
  /** Classes for the card size, e.g. `"w-60"`. Cards keep a 3:4 ratio. */
  cardClassName?: string;
  /** Degrees between neighbouring cards on the arc they ride; `0` lays them in a flat row. */
  arc?: number;
};

const ParallaxCarouselCard = ({
  item,
  index,
  count,
  position,
  width,
  parallax,
  arc,
  height,
  active,
  onSelect,
}: {
  item: ParallaxCarouselItem;
  index: number;
  count: number;
  position: MotionValue<number>;
  width: number;
  parallax: number;
  arc: number;
  height: number;
  active: boolean;
  onSelect: () => void;
}) => {
  const offset = useTransform(position, (value) =>
    wrapOffset(index - value, count)
  );
  const step = stepFor(width);
  const edge = count / 2;
  const radius = arcRadius(step, arc);
  const x = useTransform(offset, (value) =>
    arc > 0 ? radius * Math.sin(value * arc * DEG) : value * step
  );
  const y = useTransform(offset, (value) => arcDrop(step, arc, value));
  const rotate = useTransform(offset, (value) => value * arc);
  const scale = useTransform(
    offset,
    (value) => 1 - Math.min(Math.abs(value), 1) * 0.05
  );
  const opacity = useTransform(offset, (value) =>
    Math.min(1, Math.max(0, (edge - 0.5 - Math.abs(value)) / 0.5))
  );
  const pointerEvents = useTransform(offset, (value) =>
    Math.abs(value) > edge - 1 ? "none" : "auto"
  );
  const zIndex = useTransform(offset, (value) =>
    Math.round(100 - Math.abs(value) * 10)
  );
  const shade = useTransform(
    offset,
    (value) => Math.min(Math.abs(value), 1) * 0.2
  );
  const caption = useTransform(
    offset,
    (value) => 1 - Math.min(Math.abs(value) * 2, 1)
  );
  const captionY = useTransform(
    offset,
    (value) => Math.min(Math.abs(value), 1) * 12
  );
  const shift = MAX_PARALLAX_OFFSET * parallax * width;
  const imageX = useTransform(
    offset,
    (value) =>
      -Math.max(-MAX_PARALLAX_OFFSET, Math.min(MAX_PARALLAX_OFFSET, value)) *
      parallax *
      width
  );

  return (
    <motion.div
      role="group"
      aria-roledescription="slide"
      aria-label={`${index + 1} of ${count}`}
      aria-hidden={!active}
      data-slot="parallax-carousel-card"
      data-state={active ? "active" : "inactive"}
      style={{
        height,
        marginLeft: -width / 2,
        opacity,
        pointerEvents,
        rotate,
        scale,
        top: arc > 0 ? ARC_TOP : 0,
        width,
        x,
        y,
        zIndex,
      }}
      className="bg-muted absolute left-1/2 origin-center overflow-hidden rounded-2xl shadow-[0_8px_24px_-12px_rgb(0_0_0/0.35)]"
    >
      <motion.img
        src={item.src}
        alt={item.alt}
        draggable={false}
        style={{ left: -shift, width: width + shift * 2, x: imageX }}
        className="absolute inset-y-0 h-full max-w-none object-cover select-none"
      />
      <motion.div
        aria-hidden="true"
        style={{ opacity: shade }}
        className="pointer-events-none absolute inset-0 bg-black"
      />
      {item.title || item.meta ? (
        <motion.div
          style={{ opacity: caption, y: captionY }}
          className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-0.5 bg-linear-to-t from-black/65 to-transparent p-4 pt-10 text-white"
        >
          {item.title ? (
            <span className="text-sm font-medium">{item.title}</span>
          ) : null}
          {item.meta ? (
            <span className="text-xs text-white/75">{item.meta}</span>
          ) : null}
        </motion.div>
      ) : null}
      {active ? null : (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={onSelect}
          className="absolute inset-0 cursor-pointer"
        />
      )}
    </motion.div>
  );
};

const ParallaxCarouselSegment = ({
  active,
  passed,
  progress,
  autoplay,
}: {
  active: boolean;
  passed: boolean;
  progress: MotionValue<number>;
  autoplay: boolean;
}) => {
  const fill = useTransform(progress, (value) => {
    if (passed) {
      return 1;
    }
    if (!active) {
      return 0;
    }
    return autoplay ? value : 1;
  });

  return (
    <span className="bg-foreground/15 relative block h-0.5 w-full overflow-hidden rounded-full">
      <motion.span
        style={{ scaleX: fill }}
        className="bg-foreground absolute inset-0 origin-left rounded-full"
      />
    </span>
  );
};

const ParallaxCarousel = ({
  items,
  index: indexProp,
  defaultIndex = 0,
  onIndexChange,
  autoplay = 4500,
  parallax = 0.3,
  arc = 9,
  cardClassName,
  className,
  onKeyDown,
  ...props
}: ParallaxCarouselProps) => {
  const count = items.length;
  const reduceMotion = useReducedMotion();
  const [uncontrolled, setUncontrolled] = React.useState(defaultIndex);
  const index = wrapIndex(indexProp ?? uncontrolled, Math.max(count, 1));
  const indexRef = React.useRef(index);
  const position = useMotionValue(index);
  const progress = useMotionValue(0);
  const glide = React.useRef<AnimationPlaybackControls | null>(null);
  const sizerRef = React.useRef<HTMLDivElement>(null);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const panStart = React.useRef(0);
  const panned = React.useRef(false);
  const [width, setWidth] = React.useState(0);
  const [height, setHeight] = React.useState(0);
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);
  const [paused, setPaused] = React.useState(false);
  const [visible, setVisible] = React.useState(true);
  const [announce, setAnnounce] = React.useState(false);

  const glideTo = React.useCallback(
    (target: number) => {
      const current = position.get();
      const destination = current + wrapOffset(target - current, count);
      glide.current?.stop();
      glide.current = animate(
        position,
        destination,
        reduceMotion ? { duration: 0 } : GLIDE
      );
    },
    [count, position, reduceMotion]
  );

  const select = React.useCallback(
    (next: number) => {
      if (!count) {
        return;
      }
      const target = wrapIndex(next, count);
      if (
        target === indexRef.current &&
        Math.abs(position.get() - Math.round(position.get())) < 0.001
      ) {
        return;
      }
      progress.set(0);
      glideTo(target);
      if (target !== indexRef.current) {
        indexRef.current = target;
        setUncontrolled(target);
        onIndexChange?.(target);
      }
    },
    [count, glideTo, onIndexChange, position, progress]
  );

  const selectRef = React.useRef(select);
  React.useLayoutEffect(() => {
    selectRef.current = select;
  }, [select]);

  React.useEffect(() => {
    if (indexProp === undefined || index === indexRef.current) {
      return;
    }
    indexRef.current = index;
    progress.set(0);
    glideTo(index);
  }, [glideTo, index, indexProp, progress]);

  React.useLayoutEffect(() => {
    const sizer = sizerRef.current;
    if (!sizer) {
      return;
    }
    const measure = () => {
      setWidth(sizer.offsetWidth);
      setHeight(sizer.offsetHeight);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(sizer);
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    const root = rootRef.current;
    if (!root) {
      return;
    }
    let onScreen = true;
    const update = () => setVisible(onScreen && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? true;
      update();
    });
    observer.observe(root);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const autoplayMs = autoplay === false ? 0 : autoplay;
  const running =
    autoplayMs > 0 &&
    count > 1 &&
    visible &&
    ![reduceMotion, paused, hovered, focused, dragging].some(Boolean);

  React.useEffect(() => {
    if (!running) {
      return;
    }
    const remaining = (1 - progress.get()) * autoplayMs;
    const clock = animate(progress, 1, {
      duration: remaining / 1000,
      ease: "linear",
      onComplete: () => selectRef.current(indexRef.current + 1),
    });
    return () => clock.stop();
  }, [autoplayMs, index, progress, running]);

  const step = stepFor(width);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    const delta = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (delta === undefined || event.defaultPrevented) {
      return;
    }
    event.preventDefault();
    setAnnounce(true);
    select(indexRef.current + delta);
  };

  const current = items[index];

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={rootRef}
        role="region"
        aria-roledescription="carousel"
        data-slot="parallax-carousel"
        onKeyDown={handleKeyDown}
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") {
            setHovered(true);
          }
        }}
        onPointerLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setFocused(false);
          }
        }}
        className={cn("flex w-full flex-col gap-4", className)}
        {...props}
      >
        <motion.div
          data-slot="parallax-carousel-track"
          onPointerDownCapture={() => {
            panned.current = false;
          }}
          onClickCapture={(event) => {
            if (panned.current) {
              event.stopPropagation();
            }
          }}
          onPanStart={() => {
            panned.current = true;
            glide.current?.stop();
            panStart.current = position.get();
            setDragging(true);
          }}
          onPan={(_, info) => {
            if (step > 0) {
              position.set(panStart.current - info.offset.x / step);
            }
          }}
          onPanEnd={(_, info) => {
            setDragging(false);
            const projected =
              position.get() - (info.velocity.x / Math.max(step, 1)) * 0.2;
            select(Math.round(projected));
          }}
          style={trackPadding(step, arc)}
          className="relative w-full touch-pan-y overflow-hidden select-none"
        >
          <div
            ref={sizerRef}
            aria-hidden="true"
            className={cn("invisible mx-auto aspect-[3/4] w-48", cardClassName)}
          />
          {width > 0
            ? items.map((item, itemIndex) => (
                <ParallaxCarouselCard
                  key={item.id}
                  item={item}
                  index={itemIndex}
                  count={count}
                  position={position}
                  width={width}
                  parallax={reduceMotion ? 0 : parallax}
                  arc={Math.max(0, arc)}
                  height={height}
                  active={itemIndex === index}
                  onSelect={() => select(itemIndex)}
                />
              ))
            : null}
        </motion.div>
        <div className="mx-auto flex w-full max-w-xs items-center gap-3 px-1">
          <div
            data-slot="parallax-carousel-progress"
            className="flex flex-1 items-center gap-1.5"
          >
            {items.map((item, itemIndex) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Show ${item.alt}`}
                aria-current={itemIndex === index ? "true" : undefined}
                onClick={() => {
                  setAnnounce(true);
                  select(itemIndex);
                }}
                className="focus-visible:ring-ring/50 flex h-4 flex-1 cursor-pointer items-center rounded-sm outline-none focus-visible:ring-[3px]"
              >
                <ParallaxCarouselSegment
                  active={itemIndex === index}
                  passed={itemIndex < index}
                  progress={progress}
                  autoplay={autoplayMs > 0 && !reduceMotion}
                />
              </button>
            ))}
          </div>
          {autoplayMs > 0 && !reduceMotion ? (
            <button
              type="button"
              aria-label={paused ? "Play" : "Pause"}
              aria-pressed={paused}
              onClick={() => setPaused((value) => !value)}
              className="text-muted-foreground hover:text-foreground hover:bg-muted focus-visible:ring-ring/50 grid size-7 shrink-0 cursor-pointer place-items-center rounded-lg border outline-none transition-colors focus-visible:ring-[3px] [&_svg]:size-3.5"
            >
              {paused ? <PlayIcon /> : <PauseIcon />}
            </button>
          ) : null}
        </div>
        <p aria-live={announce ? "polite" : "off"} className="sr-only">
          {current ? `${index + 1} of ${count}: ${current.alt}` : ""}
        </p>
      </div>
    </MotionConfig>
  );
};

export { ParallaxCarousel };
export type { ParallaxCarouselItem, ParallaxCarouselProps };
