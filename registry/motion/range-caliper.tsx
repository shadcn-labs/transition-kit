"use client";

import { ArrowDownRight, ArrowUpRight, Sparkles } from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import type { MotionValue } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SPRING = { bounce: 0.1, duration: 0.35, type: "spring" } as const;
const SNAP = { duration: 0.18, ease: [0.23, 1, 0.32, 1] } as const;
const HEIGHT = 270;
const TOP = 44;
const BOTTOM = 246;
const LEFT = 40;
const RIGHT = 10;
const DOT = 6;
const GRAB = 16;

interface RangeCaliperPoint {
  label: string;
  value: number;
}

type Range = [from: number, to: number];

interface RangeCaliperMeasure {
  from: RangeCaliperPoint;
  to: RangeCaliperPoint;
  change: number;
  /** Change as a share of the first value, or null when that is zero. */
  ratio: number | null;
}

type RangeCaliperProps = Omit<
  React.ComponentProps<"div">,
  "defaultValue" | "onChange" | "title"
> & {
  data: RangeCaliperPoint[];
  title?: string;
  /** Measured range as two indexes into `data`, or null for none. */
  value?: Range | null;
  defaultValue?: Range | null;
  onValueChange?: (value: Range | null) => void;
  /** Adds a button on the measured range, for example to ask an agent. */
  onAsk?: (measure: RangeCaliperMeasure) => void;
  askLabel?: string;
  format?: (value: number) => string;
  formatAxis?: (value: number) => string;
  /** Names the length of the range from its number of steps. */
  formatSpan?: (steps: number) => string;
};

const plain = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
  notation: "compact",
});

const niceTop = (peak: number) => {
  const raw = Math.max(peak, 1e-9) / 3;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step =
    ([1, 2, 2.5, 5, 10].find((size) => size * power >= raw) ?? 10) * power;
  return Array.from({ length: 4 }, (_, index) => index * step);
};

const curve = (points: { x: number; y: number }[]) => {
  const slopes = points.slice(1).map((point, index) => {
    const previous = points[index];
    return (point.y - previous.y) / (point.x - previous.x || 1);
  });
  const tangents = points.map((_, index) => {
    const before = slopes[index - 1];
    const after = slopes[index];
    if (before === undefined || after === undefined) {
      return before ?? after ?? 0;
    }
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });
  return points
    .map((point, index) => {
      if (index === 0) {
        return `M${point.x},${point.y}`;
      }
      const previous = points[index - 1];
      const third = (point.x - previous.x) / 3;
      return `C${previous.x + third},${previous.y + tangents[index - 1] * third} ${point.x - third},${point.y - tangents[index] * third} ${point.x},${point.y}`;
    })
    .join("");
};

const Jaw = ({
  x,
  y,
  shown,
}: {
  x: MotionValue<number>;
  y: MotionValue<number>;
  shown: boolean;
}) => (
  <motion.g
    data-slot="range-caliper-jaw"
    style={{ x }}
    initial={false}
    animate={{ opacity: shown ? 1 : 0 }}
    transition={{ duration: 0.15 }}
  >
    <line y1={TOP - 24} y2={BOTTOM} stroke="var(--tone)" strokeWidth="1" />
    <rect
      x="-2.5"
      y={(TOP + BOTTOM) / 2 - 11}
      width="5"
      height="22"
      rx="2.5"
      fill="var(--tone)"
      stroke="var(--card)"
      strokeWidth="2"
      paintOrder="stroke"
    />
    <motion.circle
      cx="0"
      cy={y}
      r="4.5"
      fill="var(--tone)"
      stroke="var(--card)"
      strokeWidth="2"
      paintOrder="stroke"
    />
  </motion.g>
);

interface Targets {
  x1: number;
  x2: number;
  y1: number;
  y2: number;
}

const getScale = (width: number, last: number, ticks: number[]) => {
  const top = ticks.at(-1) ?? 1;
  const step = Math.max(0, width - LEFT - RIGHT) / Math.max(last, 1);
  return {
    step,
    xAt: (index: number) => LEFT + index * step,
    yAt: (amount: number) => BOTTOM - (amount / top) * (BOTTOM - TOP),
  };
};

const span = (a: number, b: number): Range | null =>
  a === b ? null : [Math.min(a, b), Math.max(a, b)];

const getMeasure = (
  data: RangeCaliperPoint[],
  [from, to]: Range
): RangeCaliperMeasure => {
  const change = data[to].value - data[from].value;
  return {
    change,
    from: data[from],
    ratio: data[from].value === 0 ? null : change / data[from].value,
    to: data[to],
  };
};

const getPercent = ({ ratio }: RangeCaliperMeasure) =>
  ratio === null
    ? ""
    : `${ratio < 0 ? "−" : "+"}${Math.abs(ratio * 100).toFixed(1)}%`;

const describe = (
  measure: RangeCaliperMeasure | null,
  point: RangeCaliperPoint,
  format: (value: number) => string
) => {
  if (!measure) {
    const headline = format(point.value);
    return {
      caption: point.label,
      headline,
      spoken: `${point.label}, ${headline}`,
    };
  }
  const { change, from, to } = measure;
  const headline = `${change < 0 ? "−" : "+"}${format(Math.abs(change))}`;
  const caption = `${from.label} to ${to.label}`;
  return {
    caption,
    headline,
    spoken: `${caption}, ${headline}, ${getPercent(measure)}`,
  };
};

const useCaliper = (width: number, targets: Targets | null) => {
  const reducedMotion = useReducedMotion();
  const x1 = useMotionValue(0);
  const x2 = useMotionValue(0);
  const y1 = useMotionValue(0);
  const y2 = useMotionValue(0);
  const clipX = useMotionValue(0);
  const clipWidth = useMotionValue(0);
  const drawnWidth = React.useRef(0);
  const wasMeasuring = React.useRef(false);
  const measuring = targets !== null;
  const start = targets?.x1 ?? LEFT;
  const end = targets?.x2 ?? width - RIGHT;
  const startY = targets?.y1 ?? 0;
  const endY = targets?.y2 ?? 0;

  React.useLayoutEffect(() => {
    if (width === 0) {
      return;
    }
    const still = reducedMotion || drawnWidth.current !== width;
    const move = (from: MotionValue<number>, to: number, jump: boolean) => {
      if (jump) {
        from.jump(to);
      } else {
        animate(from, to, SNAP);
      }
    };
    move(clipX, start, still);
    move(clipWidth, end - start, still);
    if (measuring) {
      const jump = still || !wasMeasuring.current;
      move(x1, start, jump);
      move(x2, end, jump);
      move(y1, startY, jump);
      move(y2, endY, jump);
    }
    drawnWidth.current = width;
    wasMeasuring.current = measuring;
  }, [
    clipX,
    clipWidth,
    end,
    endY,
    measuring,
    reducedMotion,
    start,
    startY,
    width,
    x1,
    x2,
    y1,
    y2,
  ]);

  return { clipWidth, clipX, x1, x2, y1, y2 };
};

type Caliper = ReturnType<typeof useCaliper>;

const Trend = ({ rising }: { rising: boolean }) => {
  const Icon = rising ? ArrowUpRight : ArrowDownRight;
  return (
    <Icon
      aria-hidden="true"
      className={cn(
        "size-6 stroke-[1.75]",
        rising
          ? "text-emerald-600 dark:text-emerald-400"
          : "text-rose-600 dark:text-rose-400"
      )}
    />
  );
};

const Drawing = ({
  data,
  width,
  ticks,
  formatAxis,
  cursor,
  measuring,
  caliper: { clipX, clipWidth, x1, x2, y1, y2 },
}: {
  data: RangeCaliperPoint[];
  width: number;
  ticks: number[];
  formatAxis: (value: number) => string;
  cursor: number | null;
  measuring: boolean;
  caliper: Caliper;
}) => {
  const id = React.useId();
  const last = data.length - 1;
  const { xAt, yAt } = getScale(width, last, ticks);
  const line = curve(
    data.map((point, index) => ({ x: xAt(index), y: yAt(point.value) }))
  );
  const area = `${line}L${xAt(last)},${BOTTOM}L${LEFT},${BOTTOM}Z`;
  const rows = Math.ceil((BOTTOM - TOP) / DOT);
  const labelCount = width < 420 ? 3 : 5;

  return (
    <svg aria-hidden="true" width={width} height={HEIGHT} className="block">
      <defs>
        <pattern
          id={`${id}-dots`}
          width={DOT}
          height={BOTTOM}
          patternUnits="userSpaceOnUse"
        >
          {Array.from({ length: rows }, (_, row) => (
            <circle
              key={row}
              cx={DOT / 2}
              cy={BOTTOM - row * DOT - DOT / 2}
              r={0.5 + (row / rows) * 1.9}
              fill="var(--tone)"
            />
          ))}
        </pattern>
        <clipPath id={`${id}-area`}>
          <path d={area} />
        </clipPath>
        <clipPath id={`${id}-range`}>
          <motion.rect x={clipX} y="0" width={clipWidth} height={HEIGHT} />
        </clipPath>
      </defs>
      {ticks.map((tick) => (
        <g key={tick} className="text-muted-foreground">
          <line
            x1={LEFT}
            x2={width - RIGHT}
            y1={yAt(tick)}
            y2={yAt(tick)}
            className="stroke-foreground/[0.07]"
          />
          <text
            x={LEFT - 8}
            y={yAt(tick)}
            dy="0.32em"
            textAnchor="end"
            className="fill-current text-[11px] tabular-nums"
          >
            {formatAxis(tick)}
          </text>
        </g>
      ))}
      {Array.from({ length: labelCount }, (_, index) => {
        const at = Math.round((index * last) / (labelCount - 1));
        let align: "start" | "middle" | "end" = "middle";
        if (index === 0) {
          align = "start";
        } else if (index === labelCount - 1) {
          align = "end";
        }
        return (
          <text
            key={at}
            x={xAt(at)}
            y={BOTTOM + 16}
            textAnchor={align}
            className="fill-muted-foreground text-[11px]"
          >
            {data[at].label}
          </text>
        );
      })}
      <g className="opacity-25 grayscale">
        <g clipPath={`url(#${id}-area)`}>
          <rect
            width={width}
            height={BOTTOM}
            fill={`url(#${id}-dots)`}
            opacity="0.7"
          />
        </g>
        <path
          d={line}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <g clipPath={`url(#${id}-range)`}>
        <g clipPath={`url(#${id}-area)`}>
          <rect width={width} height={BOTTOM} fill={`url(#${id}-dots)`} />
        </g>
        <path
          d={line}
          fill="none"
          stroke="var(--tone)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <motion.g
        initial={false}
        animate={{ opacity: measuring ? 1 : 0 }}
        transition={{ duration: 0.15 }}
      >
        <motion.line
          x1={x1}
          x2={x2}
          y1={y1}
          y2={y1}
          className="stroke-foreground"
          strokeWidth="1"
          strokeDasharray="2 3"
        />
        <motion.line
          x1={x1}
          x2={x2}
          y1={TOP - 24}
          y2={TOP - 24}
          stroke="var(--tone)"
          strokeWidth="1"
        />
      </motion.g>
      <Jaw x={x1} y={y1} shown={measuring} />
      <Jaw x={x2} y={y2} shown={measuring} />
      {cursor !== null && (
        <g>
          <line
            x1={xAt(cursor)}
            x2={xAt(cursor)}
            y1={TOP}
            y2={BOTTOM}
            className="stroke-foreground/25"
          />
          <circle
            cx={xAt(cursor)}
            cy={yAt(data[cursor].value)}
            r="4.5"
            fill="var(--tone)"
            stroke="var(--card)"
            strokeWidth="2"
            paintOrder="stroke"
          />
        </g>
      )}
    </svg>
  );
};

const Readout = ({
  measure,
  spanText,
  width,
  caliper: { x1, x2 },
  onAsk,
  askLabel,
}: {
  measure: RangeCaliperMeasure;
  spanText: string;
  width: number;
  caliper: Caliper;
  onAsk?: (measure: RangeCaliperMeasure) => void;
  askLabel: string;
}) => {
  const pill = React.useRef<HTMLDivElement>(null);
  const [pillWidth, setPillWidth] = React.useState(0);
  const percent = getPercent(measure);
  const pillX = useTransform(() => {
    const middle = (x1.get() + x2.get()) / 2 - pillWidth / 2;
    return Math.min(Math.max(middle, LEFT), width - RIGHT - pillWidth);
  });

  React.useLayoutEffect(() => {
    const node = pill.current;
    if (!node) {
      return;
    }
    const observer = new ResizeObserver(() => setPillWidth(node.offsetWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <motion.div
      ref={pill}
      data-slot="range-caliper-readout"
      className="bg-popover pointer-events-none absolute left-0 flex h-8 items-center gap-2 rounded-[10px] pr-1 pl-2.5 text-xs whitespace-nowrap tabular-nums shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_6px_16px_-8px_rgb(0_0_0/0.25)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_6px_16px_-8px_rgb(0_0_0/0.8)]"
      style={{ top: TOP - 40, x: pillX }}
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.1 } }}
    >
      <span>{percent}</span>
      <span className={cn("text-muted-foreground", !onAsk && "pr-1.5")}>
        {spanText}
      </span>
      {onAsk && (
        <motion.button
          type="button"
          data-slot="range-caliper-ask"
          className="pointer-events-auto flex h-6 items-center gap-1 rounded-[7px] bg-[#0077ff] px-2 text-white shadow-[inset_0_1px_1px_rgb(255_255_255/0.35),inset_0_-8px_12px_-8px_rgb(0_0_0/0.25)] outline-none focus-visible:ring-2 focus-visible:ring-(--tone)/40"
          whileTap={{ scale: 0.95 }}
          onClick={() => onAsk(measure)}
        >
          <Sparkles aria-hidden="true" className="size-3" />
          {askLabel}
        </motion.button>
      )}
    </motion.div>
  );
};

const RangeCaliper = ({
  data,
  title = "Revenue",
  value,
  defaultValue = null,
  onValueChange,
  onAsk,
  askLabel = "Ask why",
  format = (amount) => plain.format(amount),
  formatAxis = (amount) => compact.format(amount),
  formatSpan = (steps) => `${steps} ${steps === 1 ? "day" : "days"}`,
  className,
  ...props
}: RangeCaliperProps) => {
  const [internal, setInternal] = React.useState<Range | null>(defaultValue);
  const range = value === undefined ? internal : value;
  const [cursor, setCursor] = React.useState<number | null>(null);
  const [width, setWidth] = React.useState(0);
  const root = React.useRef<HTMLDivElement>(null);
  const drag = React.useRef<{ anchor: number; moved: boolean } | null>(null);
  const anchor = React.useRef<number | null>(null);

  const last = data.length - 1;
  const ticks = niceTop(Math.max(...data.map((point) => point.value)));
  const { xAt, yAt, step } = getScale(width, last, ticks);
  const caliper = useCaliper(
    width,
    range && {
      x1: xAt(range[0]),
      x2: xAt(range[1]),
      y1: yAt(data[range[0]].value),
      y2: yAt(data[range[1]].value),
    }
  );

  React.useLayoutEffect(() => {
    const node = root.current;
    if (!node) {
      return;
    }
    const observer = new ResizeObserver(() => {
      setWidth(node.clientWidth);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const pick = (next: Range | null) => {
    if (next?.[0] === range?.[0] && next?.[1] === range?.[1]) {
      return;
    }
    if (value === undefined) {
      setInternal(next);
    }
    onValueChange?.(next);
  };

  const nearest = (event: React.PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect();
    const index = Math.round((event.clientX - box.left - LEFT) / (step || 1));
    return Math.min(Math.max(index, 0), last);
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
    let start = nearest(event);
    if (range) {
      const gaps = range.map((index) => Math.abs(xAt(index) - x));
      const near = gaps[0] < gaps[1] ? 0 : 1;
      if (gaps[near] <= GRAB) {
        start = range[1 - near];
        drag.current = { anchor: start, moved: true };
        anchor.current = start;
        return;
      }
    }
    drag.current = { anchor: start, moved: false };
    anchor.current = start;
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const index = nearest(event);
    setCursor(index);
    if (!drag.current) {
      return;
    }
    if (index !== drag.current.anchor) {
      drag.current.moved = true;
    }
    if (drag.current.moved) {
      pick(span(drag.current.anchor, index));
    }
  };

  const onPointerUp = () => {
    if (drag.current && !drag.current.moved) {
      pick(null);
    }
    drag.current = null;
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      anchor.current = null;
      pick(null);
      return;
    }
    const at = cursor ?? range?.[1] ?? last;
    const moves: Record<string, number> = {
      ArrowLeft: at - 1,
      ArrowRight: at + 1,
      End: last,
      Home: 0,
      PageDown: at - 7,
      PageUp: at + 7,
    };
    if (!(event.key in moves)) {
      return;
    }
    event.preventDefault();
    const next = Math.min(Math.max(moves[event.key], 0), last);
    if (event.shiftKey) {
      anchor.current ??= at;
      pick(span(anchor.current, next));
    } else {
      anchor.current = null;
      pick(null);
    }
    setCursor(next);
  };

  const measure = range ? getMeasure(data, range) : null;
  const spanText = range ? formatSpan(range[1] - range[0]) : "";
  const shown = data[cursor ?? last];
  const { headline, caption, spoken } = describe(measure, shown, format);

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <div
        data-slot="range-caliper"
        className={cn(
          "bg-card text-foreground w-full rounded-[14px] p-1 font-normal shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_1px_2px_-1px_rgb(0_0_0/0.08)] [--tone:#0077ff] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.07)] dark:[--tone:#3d95ff]",
          className
        )}
        {...props}
      >
        <div className="px-3 pt-2.5">
          <div className="text-muted-foreground flex h-5 items-center justify-between gap-3 text-xs tabular-nums">
            <span className="truncate">{title}</span>
            <span className="shrink-0">{caption}</span>
          </div>
          <div className="flex items-center gap-2 text-[32px] leading-10 tracking-tight tabular-nums">
            {headline}
            {measure && <Trend rising={measure.change >= 0} />}
          </div>
        </div>
        <div ref={root} className="relative" style={{ height: HEIGHT }}>
          <div
            role="slider"
            tabIndex={0}
            aria-label={`${title}. Arrow keys read a point, Shift and arrow keys measure a range`}
            aria-valuemin={0}
            aria-valuemax={last}
            aria-valuenow={cursor ?? last}
            aria-valuetext={spoken}
            data-slot="range-caliper-plot"
            className="absolute inset-0 cursor-crosshair touch-pan-y rounded-[10px] outline-none select-none focus-visible:ring-2 focus-visible:ring-(--tone)/40"
            onKeyDown={onKeyDown}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onPointerLeave={() => setCursor(null)}
          >
            {width > 0 && (
              <Drawing
                data={data}
                width={width}
                ticks={ticks}
                formatAxis={formatAxis}
                cursor={measure ? null : cursor}
                measuring={measure !== null}
                caliper={caliper}
              />
            )}
          </div>
          <AnimatePresence>
            {measure && width > 0 && (
              <Readout
                key="readout"
                measure={measure}
                spanText={spanText}
                width={width}
                caliper={caliper}
                onAsk={onAsk}
                askLabel={askLabel}
              />
            )}
          </AnimatePresence>
        </div>
        <table className="sr-only">
          <caption>{title}</caption>
          <tbody>
            {data.map((point) => (
              <tr key={point.label}>
                <th scope="row">{point.label}</th>
                <td>{format(point.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </MotionConfig>
  );
};

export { RangeCaliper };
export type { RangeCaliperMeasure, RangeCaliperPoint, RangeCaliperProps };
