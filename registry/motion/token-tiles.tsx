"use client";

import { TriangleAlert } from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const FALL = { bounce: 0.22, duration: 0.55, type: "spring" } as const;
const GAP = 2;
const ACROSS = 2;
const TARGET_TILES = 30;
const COLORS = ["var(--chart-3)", "var(--chart-1)", "var(--chart-5)"];

interface TokenTilesSeries {
  id: string;
  label: string;
  /** Defaults to the theme's chart colors. */
  color?: string;
}

interface TokenTilesDay {
  /** Short label under the column. */
  label: string;
  /** Full label for the readout. */
  title?: string;
  /** Amount per series id. */
  values: Record<string, number>;
}

type TokenTilesProps = Omit<React.ComponentProps<"div">, "title"> & {
  data: TokenTilesDay[];
  series: TokenTilesSeries[];
  title?: string;
  /** Daily limit, drawn as a line across the columns. */
  budget?: number;
  /** What one tile stands for. Picked from the data when left out. */
  tile?: number;
  unit?: string;
  format?: (value: number) => string;
};

const compact = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
  notation: "compact",
});
const formatCompact = (value: number) => compact.format(value);

const niceStep = (raw: number) => {
  const power = 10 ** Math.floor(Math.log10(Math.max(raw, 1e-9)));
  const step = [1, 2, 5, 10].find((size) => size * power >= raw) ?? 10;
  return step * power;
};

const sum = (day: TokenTilesDay, ids: string[]) =>
  ids.reduce((total, id) => total + (day.values[id] ?? 0), 0);

const stack = (day: TokenTilesDay, ids: string[], tile: number) => {
  const tiles: { id: string; key: string }[] = [];
  let running = 0;
  for (const id of ids) {
    const before = Math.round(running / tile);
    running += day.values[id] ?? 0;
    const count = Math.round(running / tile) - before;
    for (let index = 0; index < count; index += 1) {
      tiles.push({ id, key: `${id}-${index}` });
    }
  }
  return tiles;
};

const Count = ({
  value,
  format,
}: {
  value: number;
  format: (value: number) => string;
}) => {
  const spring = useSpring(value, { bounce: 0, duration: 350 });
  const text = useTransform(spring, format);
  const reducedMotion = useReducedMotion();
  React.useEffect(() => {
    if (reducedMotion) {
      spring.jump(value);
    } else {
      spring.set(value);
    }
  }, [reducedMotion, spring, value]);
  return <motion.span aria-hidden="true">{text}</motion.span>;
};

const Column = ({
  day,
  ids,
  colors,
  tile,
  size,
  index,
  dimmed,
  settled,
}: {
  day: TokenTilesDay;
  ids: string[];
  colors: Record<string, string>;
  tile: number;
  size: number;
  index: number;
  dimmed: boolean;
  settled: boolean;
}) => (
  <div
    data-slot="token-tiles-column"
    className={cn(
      "absolute inset-y-0 left-1/2 transition-opacity duration-200",
      dimmed && "opacity-30"
    )}
    style={{ marginLeft: -(size + GAP / 2) }}
  >
    <AnimatePresence>
      {stack(day, ids, tile).map(({ id, key }, position) => {
        const row = Math.floor(position / ACROSS);
        return (
          <motion.span
            key={key}
            className="absolute bottom-0 left-0 rounded-[2.5px]"
            style={{ backgroundColor: colors[id], height: size, width: size }}
            initial={{ opacity: 0, scale: 1, y: -(row + 9) * (size + GAP) }}
            animate={{
              opacity: 1,
              scale: 1,
              x: (position % ACROSS) * (size + GAP),
              y: -row * (size + GAP),
            }}
            exit={{
              opacity: 0,
              scale: 0.2,
              transition: { delay: index * 0.008, duration: 0.16 },
            }}
            transition={{
              ...FALL,
              delay: settled
                ? 0.08 + index * 0.008 + row * 0.008
                : index * 0.03 + row * 0.025,
              opacity: { delay: index * 0.03 + row * 0.025, duration: 0.1 },
            }}
          />
        );
      })}
    </AnimatePresence>
  </div>
);

const TokenTiles = ({
  data,
  series,
  title = "Tokens",
  budget,
  tile: tileProp,
  unit = "tokens",
  format = formatCompact,
  className,
  ...props
}: TokenTilesProps) => {
  const [hidden, setHidden] = React.useState<string[]>([]);
  const [active, setActive] = React.useState<number | null>(null);
  const [width, setWidth] = React.useState(0);
  const [settled, setSettled] = React.useState(false);
  const plot = React.useRef<HTMLDivElement>(null);

  React.useLayoutEffect(() => {
    const node = plot.current;
    if (!node) {
      return;
    }
    const observer = new ResizeObserver(() => setWidth(node.clientWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    const timer = window.setTimeout(() => setSettled(true), 1200);
    return () => window.clearTimeout(timer);
  }, []);

  const colors = Object.fromEntries(
    series.map(({ id, color }, index) => [
      id,
      color ?? COLORS[index % COLORS.length],
    ])
  );
  const allIds = series.map(({ id }) => id);
  const ids = allIds.filter((id) => !hidden.includes(id));
  const peak = Math.max(...data.map((day) => sum(day, allIds)), budget ?? 0);
  const tile = tileProp ?? niceStep(peak / TARGET_TILES);
  const rows = Math.ceil(peak / tile / ACROSS) + 1;
  const slot = width / Math.max(data.length, 1);
  const size = Math.min(11, Math.max(4, Math.floor((slot * 0.8 - GAP) / 2)));
  const height = rows * (size + GAP);
  const labelEvery = slot < 20 ? 2 : 1;

  const day = active === null ? undefined : data[active];
  const amount = (id: string) =>
    day
      ? (day.values[id] ?? 0)
      : data.reduce((total, entry) => total + (entry.values[id] ?? 0), 0);
  const total = ids.reduce((value, id) => value + amount(id), 0);
  const isOver = (entry: TokenTilesDay) =>
    budget !== undefined && sum(entry, ids) > budget;
  const overDays = data.filter(isOver).length;

  const describe = (entry: TokenTilesDay) =>
    `${entry.title ?? entry.label}: ${format(sum(entry, ids))} ${unit}${
      isOver(entry) ? ", over budget" : ""
    }`;

  const note = () => {
    if (budget === undefined) {
      return null;
    }
    if (day) {
      const over = sum(day, ids) - budget;
      return over > 0
        ? { over: true, text: `${format(over)} over budget` }
        : { over: false, text: `${format(-over)} to spare` };
    }
    return overDays > 0
      ? { over: true, text: `${overDays} days over budget` }
      : { over: false, text: "Within budget" };
  };
  const status = note();

  const toggle = (id: string) => {
    setSettled(true);
    if (!hidden.includes(id)) {
      setHidden([...hidden, id]);
      return;
    }
    setHidden(hidden.filter((entry) => entry !== id));
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const at = active ?? data.length;
    const targets: Record<string, number> = {
      ArrowLeft: Math.max(0, at - 1),
      ArrowRight: Math.min(data.length - 1, active === null ? 0 : at + 1),
      End: data.length - 1,
      Home: 0,
    };
    if (event.key in targets) {
      event.preventDefault();
      setActive(targets[event.key]);
    } else if (event.key === "Escape") {
      setActive(null);
    }
  };

  return (
    <MotionConfig reducedMotion="user" transition={FALL}>
      <div
        data-slot="token-tiles"
        className={cn(
          "bg-card text-foreground w-full rounded-[14px] p-1 font-normal shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_1px_2px_-1px_rgb(0_0_0/0.08)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.07)]",
          className
        )}
        {...props}
      >
        <div className="px-3 pt-2.5">
          <div className="text-muted-foreground flex h-5 items-center justify-between gap-3 text-xs">
            <span className="truncate">
              {day?.title ?? day?.label ?? title}
            </span>
            {status && (
              <span
                className={cn(
                  "flex shrink-0 items-center gap-1 tabular-nums",
                  status.over && "text-amber-700 dark:text-amber-400"
                )}
              >
                {status.over && (
                  <TriangleAlert aria-hidden="true" className="size-3" />
                )}
                {status.text}
              </span>
            )}
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[32px] leading-10 tracking-tight tabular-nums">
              <Count value={total} format={format} />
              <span className="sr-only">{format(total)}</span>
            </span>
            <span className="text-muted-foreground text-sm">{unit}</span>
          </div>
        </div>
        <div className="px-3 pt-3 pb-3">
          <div
            ref={plot}
            role="slider"
            tabIndex={0}
            aria-label={`${title} by day`}
            aria-valuemin={1}
            aria-valuemax={data.length}
            aria-valuenow={(active ?? data.length - 1) + 1}
            aria-valuetext={describe(data[active ?? data.length - 1])}
            data-slot="token-tiles-plot"
            className="relative touch-pan-y rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-4 focus-visible:ring-offset-(--card)"
            onKeyDown={onKeyDown}
            onBlur={() => setActive(null)}
            onPointerLeave={() => setActive(null)}
            onPointerMove={(event) => {
              const box = event.currentTarget.getBoundingClientRect();
              const at = Math.floor(
                ((event.clientX - box.left) / box.width) * data.length
              );
              setActive(Math.min(Math.max(at, 0), data.length - 1));
            }}
          >
            <div
              className="border-foreground/10 relative flex border-b"
              style={{ height: height + 14 }}
            >
              {width > 0 &&
                data.map((entry, index) => {
                  const columnRows = Math.ceil(
                    Math.round(sum(entry, ids) / tile) / ACROSS
                  );
                  return (
                    <div key={entry.label} className="relative mb-0.5 flex-1">
                      <Column
                        day={entry}
                        ids={ids}
                        colors={colors}
                        tile={tile}
                        size={size}
                        index={index}
                        dimmed={active !== null && active !== index}
                        settled={settled}
                      />
                      {isOver(entry) && (
                        <motion.span
                          aria-hidden="true"
                          className="absolute bottom-0 left-1/2 -ml-[5px] text-amber-600 dark:text-amber-400"
                          initial={{ opacity: 0 }}
                          animate={{
                            opacity:
                              active !== null && active !== index ? 0.3 : 1,
                            y: -columnRows * (size + GAP) - 2,
                          }}
                        >
                          <TriangleAlert className="size-2.5" />
                        </motion.span>
                      )}
                    </div>
                  );
                })}
              {budget !== undefined && (
                <div
                  aria-hidden="true"
                  data-slot="token-tiles-budget"
                  className="pointer-events-none absolute inset-x-0"
                  style={{
                    bottom: (budget / tile / ACROSS) * (size + GAP) + 1,
                  }}
                >
                  <svg className="text-muted-foreground block h-px w-full overflow-visible">
                    <line
                      x2="100%"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeDasharray="6 4"
                    />
                  </svg>
                  <span className="bg-card text-muted-foreground absolute bottom-1.5 left-0 rounded-sm pr-1 text-[11px] leading-none tabular-nums">
                    Budget {format(budget)}
                  </span>
                </div>
              )}
            </div>
            <div
              aria-hidden="true"
              className="text-muted-foreground flex pt-1.5 text-[11px] leading-none tabular-nums"
            >
              {data.map((entry, index) => (
                <span
                  key={entry.label}
                  className={cn(
                    "flex-1 text-center transition-colors duration-200",
                    active === index && "text-foreground"
                  )}
                >
                  {index % labelEvery === 0 || active === index
                    ? entry.label
                    : ""}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div
          data-slot="token-tiles-legend"
          className="bg-muted dark:bg-background flex flex-wrap items-center gap-1 rounded-[10px] p-1.5"
        >
          {series.map(({ id, label }) => {
            const shown = ids.includes(id);
            return (
              <button
                key={id}
                type="button"
                aria-pressed={shown}
                data-slot="token-tiles-toggle"
                className={cn(
                  "flex h-7 items-center gap-1.5 rounded-lg px-2 text-xs transition-[background-color,box-shadow,color] duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                  shown
                    ? "bg-card shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_-1px_rgb(0_0_0/0.08)] dark:bg-white/[0.08] dark:shadow-none"
                    : "text-muted-foreground"
                )}
                onClick={() => toggle(id)}
              >
                <motion.span
                  aria-hidden="true"
                  className="size-2 rounded-[2px]"
                  style={{ backgroundColor: colors[id] }}
                  animate={{
                    opacity: shown ? 1 : 0.35,
                    scale: shown ? 1 : 0.7,
                  }}
                />
                {label}
                <span className="text-muted-foreground min-w-8 text-right tabular-nums">
                  {format(amount(id))}
                </span>
              </button>
            );
          })}
          <span className="text-muted-foreground ml-auto flex items-center gap-1.5 px-1.5 text-[11px] whitespace-nowrap tabular-nums">
            <span
              aria-hidden="true"
              className="bg-foreground/35 size-2 rounded-[2px]"
            />
            {format(tile)}
          </span>
        </div>
        <div className="sr-only">
          <table>
            <caption>{title}</caption>
            <thead>
              <tr>
                <th scope="col">Day</th>
                {series.map(({ id, label }) => (
                  <th key={id} scope="col">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((entry) => (
                <tr key={entry.label}>
                  <th scope="row">{entry.title ?? entry.label}</th>
                  {series.map(({ id }) => (
                    <td key={id}>{format(entry.values[id] ?? 0)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </MotionConfig>
  );
};

export { TokenTiles };
export type { TokenTilesDay, TokenTilesProps, TokenTilesSeries };
