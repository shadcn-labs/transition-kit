"use client";

import {
  animate,
  AnimatePresence,
  motion,
  MotionConfig,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import type { MotionValue } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const FIRST_STAMP = 0.03;
const LAST_STAMP = 0.56;
const GATHER = [0.66, 0.94];
const GATHER_SPRING = { damping: 30, mass: 0.5, stiffness: 190 } as const;
const GATHER_STAGGER = 0.45;
const PRESS_SECONDS = 0.34;
const IMPACT_SECONDS = 0.16;
const QUEUE_SECONDS = 0.09;
const KNOCK_SPRING = { damping: 17, stiffness: 620, type: "spring" } as const;
const KNOCK_SPEED = 95;

const TILTS = [-7, 5, -4, 9, -10, 4, 7, -5];
const SHAPES = ["box", "oval", "double", "box", "pill", "double"] as const;
const SEEDS = [3, 11, 27];

const EDGE = 18;
const TEXT_GAP = 14;
const SCALES = [1.3, 1.15, 1, 0.86, 0.72];
const TRIES = 40;
const SPOTS_PER_MARK = 70;

type LogoStampShape = "box" | "double" | "oval" | "pill";

interface LogoStampsItem {
  /** The company's name, read out in place of the logo. */
  name: string;
  /** An image URL, or an inline SVG or text that uses `currentColor`. */
  logo: React.ReactNode;
  /** One short result, shown under the wall while this logo is hovered. */
  result?: string;
  href?: string;
  shape?: LogoStampShape;
}

interface Size {
  width: number;
  height: number;
}

interface Point {
  x: number;
  y: number;
}

interface Layout {
  scale: number;
  spots: Point[];
  textShift: number;
}

const FRAMES: Record<LogoStampShape, { frame: string; pad: string }> = {
  box: {
    frame: "rounded-[5px] border-[3px]",
    pad: "-inset-x-3.5 -inset-y-2.5",
  },
  double: {
    frame: "rounded-[4px] border-[5px] border-double",
    pad: "-inset-x-4 -inset-y-3",
  },
  oval: {
    frame: "rounded-[50%] border-[3px]",
    pad: "-inset-x-7 -inset-y-3.5",
  },
  pill: {
    frame: "rounded-full border-[3px]",
    pad: "-inset-x-5 -inset-y-2.5",
  },
};

const mix = (from: number, to: number, amount: number) =>
  from + (to - from) * amount;

const clamp = (value: number, low = 0, high = 1) =>
  Math.min(high, Math.max(low, value));

const fraction = (value: number) => value - Math.floor(value);

const easeInOut = (value: number) => value * value * (3 - 2 * value);

/** Space between two boxes given by their centres, negative when they overlap. */
const gapBetween = (a: Point, aSize: Size, b: Point, bSize: Size) => {
  const across = Math.abs(a.x - b.x) - (aSize.width + bSize.width) / 2;
  const down = Math.abs(a.y - b.y) - (aSize.height + bSize.height) / 2;
  return across > 0 && down > 0
    ? Math.hypot(across, down)
    : Math.max(across, down);
};

const scatterOnce = (seed: number, stage: Size, text: Size, marks: Size[]) => {
  const centre = { x: stage.width / 2, y: stage.height / 2 };
  const spots: Point[] = [];
  let tightest = Number.POSITIVE_INFINITY;
  for (const [index, mark] of marks.entries()) {
    const reach = {
      x: Math.max(0, stage.width - mark.width - EDGE * 2),
      y: Math.max(0, stage.height - mark.height - EDGE * 2),
    };
    let best = centre;
    let bestGap = Number.NEGATIVE_INFINITY;
    for (let pick = 0; pick < SPOTS_PER_MARK; pick += 1) {
      const step = seed * 131 + index * SPOTS_PER_MARK + pick;
      const spot = {
        x: centre.x + (fraction(step * 0.7549) - 0.5) * reach.x,
        y: centre.y + (fraction(step * 0.5698) - 0.5) * reach.y,
      };
      let gap = gapBetween(spot, mark, centre, text) - TEXT_GAP;
      if (gap > 0) {
        gap = Number.POSITIVE_INFINITY;
      }
      for (const [other, placed] of spots.entries()) {
        gap = Math.min(gap, gapBetween(spot, mark, placed, marks[other]));
      }
      if (gap > bestGap) {
        best = spot;
        bestGap = gap;
      }
    }
    spots.push(best);
    tightest = Math.min(tightest, bestGap);
  }
  return { spots, tightest };
};

/** Finds a spot for every mark that clears the text, the edges and the others. */
const scatter = (stage: Size, text: Size, marks: Size[]) => {
  let best = {
    scale: 1,
    spots: [] as Point[],
    tightest: Number.NEGATIVE_INFINITY,
  };
  for (const scale of SCALES) {
    const sized = marks.map(({ height, width }) => ({
      height: height * scale + width * scale * 0.12,
      width: width * scale + height * scale * 0.12,
    }));
    for (let seed = 1; seed <= TRIES; seed += 1) {
      const result = scatterOnce(seed, stage, text, sized);
      if (result.tightest > best.tightest) {
        best = { ...result, scale };
      }
    }
    if (best.tightest >= 6) {
      break;
    }
  }
  return best;
};

const Logo = ({ logo }: { logo: React.ReactNode }) => {
  if (typeof logo !== "string") {
    return logo;
  }
  const mask = `url(${JSON.stringify(logo)}) center / contain no-repeat`;
  return (
    <span className="relative block">
      <img
        src={logo}
        alt=""
        draggable={false}
        className="h-[1.6em] w-auto max-w-none opacity-0"
      />
      <span
        className="absolute inset-0 bg-current"
        style={{ WebkitMask: mask, mask }}
      />
    </span>
  );
};

/** Rough edges and thin patches, the way ink takes to paper. */
const InkFilters = ({ id }: { id: string }) => (
  <svg aria-hidden="true" className="pointer-events-none absolute size-0">
    {SEEDS.map((seed, index) => (
      <filter
        key={seed}
        id={`${id}-${index}`}
        x="-5%"
        y="-10%"
        width="110%"
        height="120%"
        colorInterpolationFilters="sRGB"
      >
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.09"
          numOctaves={2}
          seed={seed}
          result="wobble"
        />
        <feDisplacementMap
          in="SourceGraphic"
          in2="wobble"
          scale={1.5}
          xChannelSelector="R"
          yChannelSelector="G"
          result="rough"
        />
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.32"
          numOctaves={3}
          seed={seed + 1}
        />
        <feColorMatrix
          values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  5 0 0 0 -1.2"
          result="grain"
        />
        <feComposite in="rough" in2="grain" operator="in" />
      </filter>
    ))}
  </svg>
);

interface MarkProps {
  active: boolean;
  delay: number;
  dimmed: boolean;
  filter: string;
  gather: MotionValue<number>;
  item: LogoStampsItem;
  /** 0 for the first mark to leave for the wall, 1 for the last. */
  order: number;
  landed: boolean;
  offset: Point;
  scale: number;
  shape: LogoStampShape;
  still: boolean;
  tilt: number;
  onActiveChange: (active: boolean) => void;
  onImpact: () => void;
}

const Mark = ({
  active,
  delay,
  dimmed,
  filter,
  gather,
  item,
  order,
  landed,
  offset,
  scale,
  shape,
  still,
  tilt,
  onActiveChange,
  onImpact,
}: MarkProps) => {
  const home = useTransform(gather, (value) =>
    still
      ? 1
      : easeInOut(clamp(value * (1 + GATHER_STAGGER) - GATHER_STAGGER * order))
  );
  const x = useTransform(home, (value) => offset.x * (1 - value));
  const y = useTransform(home, (value) => offset.y * (1 - value));
  const rotate = useTransform(home, (value) => tilt * (1 - value));
  const size = useTransform(home, (value) => mix(scale, 1, value));
  const worn = useTransform(home, [0.35, 0.95], [1, 0]);
  const clean = useTransform(home, [0.35, 0.95], [0, 1]);

  const impact = React.useRef(onImpact);
  React.useLayoutEffect(() => {
    impact.current = onImpact;
  }, [onImpact]);

  React.useEffect(() => {
    if (!landed || still) {
      return;
    }
    const timer = window.setTimeout(
      () => impact.current(),
      (delay + IMPACT_SECONDS) * 1000
    );
    return () => window.clearTimeout(timer);
  }, [delay, landed, still]);

  const { frame, pad } = FRAMES[shape];
  const face = (
    <>
      <motion.span
        aria-hidden="true"
        data-slot="logo-stamps-ink"
        className={cn(
          "pointer-events-none absolute grid place-items-center text-(--logo-stamps-ink,var(--foreground))",
          pad
        )}
        style={{ filter, opacity: worn }}
      >
        <span className={cn("absolute inset-0 border-current", frame)} />
        <Logo logo={item.logo} />
      </motion.span>
      <motion.span
        aria-hidden="true"
        data-slot="logo-stamps-logo"
        className="block"
        style={{ opacity: clean }}
      >
        <Logo logo={item.logo} />
      </motion.span>
      <span className="sr-only">
        {item.result ? `${item.name}: ${item.result}` : item.name}
      </span>
    </>
  );
  const faceProps = {
    className: cn(
      "relative block rounded-md outline-none transition-opacity duration-200 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-offset-8 focus-visible:ring-offset-background",
      dimmed && "opacity-30"
    ),
    "data-active": active || undefined,
    onBlur: () => onActiveChange(false),
    onFocus: () => onActiveChange(true),
    onPointerEnter: () => onActiveChange(true),
    onPointerLeave: (event: React.PointerEvent) => {
      if (event.pointerType === "mouse") {
        onActiveChange(false);
      }
    },
  };

  let control = <span {...faceProps}>{face}</span>;
  if (item.href) {
    control = (
      <a href={item.href} draggable={false} {...faceProps}>
        {face}
      </a>
    );
  } else if (item.result) {
    control = (
      <button type="button" {...faceProps}>
        {face}
      </button>
    );
  }

  return (
    <motion.div
      data-slot="logo-stamps-mark"
      data-landed={landed || undefined}
      className={cn("w-fit", !landed && "pointer-events-none")}
      style={{ rotate, scale: size, x, y }}
    >
      <motion.div
        initial={false}
        animate={
          landed
            ? { opacity: 1, scale: [null, 0.94, 1] }
            : { opacity: 0, scale: 1.7 }
        }
        transition={
          landed
            ? {
                opacity: { delay, duration: 0.1 },
                scale: {
                  delay,
                  duration: PRESS_SECONDS,
                  ease: ["easeIn", "easeOut"],
                  times: [0, IMPACT_SECONDS / PRESS_SECONDS, 1],
                },
              }
            : { opacity: { duration: 0.14 }, scale: { duration: 0.2 } }
        }
      >
        {control}
      </motion.div>
    </motion.div>
  );
};

type LogoStampsProps = Omit<React.ComponentProps<"section">, "children"> & {
  items: LogoStampsItem[];
  /** The headline the logos are stamped around. */
  statement: React.ReactNode;
  /** The line under the wall while no logo is hovered. */
  caption?: React.ReactNode;
  /** Shown under the wall once it's built, such as a button. */
  children?: React.ReactNode;
  /** Screens of scrolling from the first stamp to the finished wall. */
  length?: number;
  /** The scrolling element, when it isn't the page. */
  container?: React.RefObject<HTMLElement | null>;
};

const LogoStamps = ({
  items,
  statement,
  caption,
  children,
  length = 3,
  container,
  className,
  onFocus,
  ref,
  style,
  ...props
}: LogoStampsProps) => {
  const still = useReducedMotion() ?? false;
  const filterId = `ink-${React.useId().replaceAll(/[^\w-]/gu, "")}`;
  const rootRef = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => rootRef.current as HTMLElement, []);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const statementRef = React.useRef<HTMLHeadingElement>(null);
  const wallRef = React.useRef<HTMLUListElement>(null);

  const [layout, setLayout] = React.useState<Layout | null>(null);
  const [stamps, setStamps] = React.useState({ count: 0, from: 0 });
  const [gathered, setGathered] = React.useState(false);
  const [active, setActive] = React.useState<string | null>(null);

  const total = items.length;
  const { scrollYProgress } = useScroll({
    container,
    offset: ["start start", "end end"],
    target: rootRef,
  });
  const gather = useSpring(
    useTransform(scrollYProgress, GATHER, [0, 1]),
    GATHER_SPRING
  );
  const textShift = layout?.textShift ?? 0;
  const statementY = useTransform(gather, (value) =>
    still ? 0 : textShift * (1 - easeInOut(clamp(value)))
  );
  const knockX = useMotionValue(0);
  const knockY = useMotionValue(0);

  const settle = React.useCallback(
    (progress: number) => {
      const step = (LAST_STAMP - FIRST_STAMP) / Math.max(1, total - 1);
      const count = clamp(
        Math.floor((progress - FIRST_STAMP) / step + 1.0001),
        0,
        total
      );
      setStamps((current) =>
        current.count === count ? current : { count, from: current.count }
      );
      setGathered(progress > mix(GATHER[0], GATHER[1], 0.72));
    },
    [total]
  );
  useMotionValueEvent(scrollYProgress, "change", settle);
  React.useEffect(() => {
    settle(scrollYProgress.get());
  }, [scrollYProgress, settle]);

  React.useLayoutEffect(() => {
    const { current: stage } = stageRef;
    const { current: text } = statementRef;
    const { current: wall } = wallRef;
    if (!stage || !text || !wall || still) {
      return;
    }
    const measure = () => {
      const marks = [
        ...wall.querySelectorAll<HTMLElement>('[data-slot="logo-stamps-mark"]'),
      ];
      const frames = marks.map((mark) => {
        const ink = mark.querySelector<HTMLElement>(
          '[data-slot="logo-stamps-ink"]'
        );
        return {
          height: ink?.offsetHeight ?? mark.offsetHeight,
          width: ink?.offsetWidth ?? mark.offsetWidth,
        };
      });
      const size = { height: stage.clientHeight, width: stage.clientWidth };
      const { scale, spots } = scatter(
        size,
        { height: text.offsetHeight, width: text.offsetWidth },
        frames
      );
      setLayout({
        scale,
        spots: marks.map((mark, index) => ({
          x: (spots[index]?.x ?? 0) - mark.offsetLeft - mark.offsetWidth / 2,
          y: (spots[index]?.y ?? 0) - mark.offsetTop - mark.offsetHeight / 2,
        })),
        textShift: size.height / 2 - text.offsetTop - text.offsetHeight / 2,
      });
    };
    measure();
    const resize = new ResizeObserver(measure);
    for (const node of [stage, text, wall]) {
      resize.observe(node);
    }
    return () => resize.disconnect();
  }, [items, still]);

  const knock = (index: number) => {
    const { current: stage } = stageRef;
    const { current: wall } = wallRef;
    const mark = wall?.children[index]?.firstElementChild;
    if (!stage || !mark) {
      return;
    }
    const from = mark.getBoundingClientRect();
    const box = stage.getBoundingClientRect();
    const away = {
      x: box.left + box.width / 2 - from.left - from.width / 2,
      y: box.top + box.height / 2 - from.top - from.height / 2,
    };
    const distance = Math.hypot(away.x, away.y) || 1;
    animate(knockX, 0, {
      ...KNOCK_SPRING,
      velocity: (away.x / distance) * KNOCK_SPEED,
    });
    animate(knockY, 0, {
      ...KNOCK_SPRING,
      velocity: (away.y / distance) * KNOCK_SPEED,
    });
  };

  const handleFocus = (event: React.FocusEvent<HTMLElement>) => {
    onFocus?.(event);
    const { current: root } = rootRef;
    const hidden = !still && !gathered;
    if (!root || !hidden || !event.target.matches(":focus-visible")) {
      return;
    }
    if (!stageRef.current?.contains(event.target)) {
      return;
    }
    const scroller = container?.current;
    const floor = scroller
      ? scroller.getBoundingClientRect().bottom
      : window.innerHeight;
    (scroller ?? window).scrollBy({
      top: root.getBoundingClientRect().bottom - floor,
    });
  };

  const done = still || gathered;
  const result = done
    ? items.find(({ name }) => name === active)?.result
    : undefined;

  return (
    <MotionConfig reducedMotion="user">
      <section
        ref={rootRef}
        data-slot="logo-stamps"
        data-gathered={done || undefined}
        {...props}
        onFocus={handleFocus}
        className={cn(
          "bg-background text-foreground @container relative",
          className
        )}
        style={{
          height: still
            ? undefined
            : `calc(var(--logo-stamps-height, 100svh) * ${1 + Math.max(0.5, length)})`,
          ...style,
        }}
      >
        <InkFilters id={filterId} />
        <div
          ref={stageRef}
          data-slot="logo-stamps-stage"
          className={cn(
            "flex w-full flex-col items-center justify-center overflow-clip px-5 text-center",
            still
              ? "relative py-20"
              : "sticky top-0 h-(--logo-stamps-height,100svh)"
          )}
        >
          <motion.h2
            ref={statementRef}
            data-slot="logo-stamps-statement"
            className="relative isolate z-10 max-w-[17em] text-2xl leading-[1.15] font-medium tracking-tight text-balance @lg:text-3xl @3xl:text-5xl"
            style={{ x: knockX, y: statementY }}
          >
            <span
              aria-hidden="true"
              className="bg-background absolute -inset-x-2 -inset-y-1 -z-10 rounded-2xl blur-[6px]"
            />
            <motion.span className="block" style={{ y: knockY }}>
              {statement}
            </motion.span>
          </motion.h2>
          <ul
            ref={wallRef}
            data-slot="logo-stamps-wall"
            className="mt-9 flex w-full max-w-4xl flex-wrap justify-center gap-y-6 text-[0.95rem] @lg:mt-12 @lg:gap-y-8 @3xl:text-xl"
          >
            {items.map((item, index) => (
              <li
                key={item.name}
                className="flex basis-1/2 items-center justify-center @lg:basis-1/4"
              >
                <Mark
                  active={done && active === item.name}
                  delay={Math.max(0, index - stamps.from) * QUEUE_SECONDS}
                  dimmed={done && active !== null && active !== item.name}
                  filter={`url(#${filterId}-${index % SEEDS.length})`}
                  gather={gather}
                  item={item}
                  landed={still || index < stamps.count}
                  offset={layout?.spots[index] ?? { x: 0, y: 0 }}
                  order={index / Math.max(1, total - 1)}
                  scale={layout?.scale ?? 1}
                  shape={item.shape ?? SHAPES[index % SHAPES.length]}
                  still={still}
                  tilt={TILTS[index % TILTS.length]}
                  onActiveChange={(next) =>
                    setActive((current) => {
                      if (next) {
                        return item.name;
                      }
                      return current === item.name ? null : current;
                    })
                  }
                  onImpact={() => knock(index)}
                />
              </li>
            ))}
          </ul>
          <motion.div
            data-slot="logo-stamps-footer"
            initial={false}
            animate={{ opacity: done ? 1 : 0, y: done ? 0 : 10 }}
            transition={{ duration: done ? 0.4 : 0.15, ease: "easeOut" }}
            className={cn(
              "mt-8 flex w-full flex-col items-center gap-5 @lg:mt-11",
              !done && "pointer-events-none"
            )}
          >
            <div className="text-muted-foreground grid min-h-10 w-full max-w-md place-items-center text-sm text-balance *:[grid-area:1/1] @lg:min-h-5 @lg:max-w-none">
              <motion.p
                initial={false}
                animate={{
                  filter: result ? "blur(4px)" : "blur(0px)",
                  opacity: result ? 0 : 1,
                }}
                transition={{ duration: 0.18 }}
              >
                {caption}
              </motion.p>
              <AnimatePresence initial={false}>
                {result ? (
                  <motion.p
                    key={active}
                    aria-hidden="true"
                    className="text-foreground"
                    initial={{ filter: "blur(4px)", opacity: 0, y: 6 }}
                    animate={{ filter: "blur(0px)", opacity: 1, y: 0 }}
                    exit={{ filter: "blur(4px)", opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                  >
                    {result}
                  </motion.p>
                ) : null}
              </AnimatePresence>
            </div>
            {children}
          </motion.div>
        </div>
      </section>
    </MotionConfig>
  );
};

export { LogoStamps };
export type { LogoStampShape, LogoStampsItem, LogoStampsProps };
