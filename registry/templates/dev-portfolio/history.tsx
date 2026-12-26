"use client";

import { GitBranchIcon } from "lucide-react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import type { Commit } from "@/registry/templates/dev-portfolio/data";

const LANES = [10, 34];
const DOT = 14;

interface Rail {
  height: number;
  main: string;
  stops: number[];
  walk: string;
}

const laneOf = ({ branch }: Commit) => LANES[branch ? 1 : 0];

/** Follows the commits in order, swinging out to the branch and back to main. */
const walkOf = (commits: Commit[], stops: number[]) => {
  let path = "";
  for (const [index, commit] of commits.entries()) {
    const x = laneOf(commit);
    const y = stops[index];
    if (index === 0) {
      path = `M${x} ${y}`;
    } else {
      const before = laneOf(commits[index - 1]);
      const bend = Math.min(56, (y - stops[index - 1]) / 2);
      path +=
        before === x
          ? `V${y}`
          : `V${y - bend}C${before} ${y - bend / 2} ${x} ${y - bend / 2} ${x} ${y}`;
    }
  }
  return path;
};

const lengthAt = (path: SVGPathElement, y: number) => {
  let low = 0;
  let high = path.getTotalLength();
  for (let step = 0; step < 14; step += 1) {
    const middle = (low + high) / 2;
    if (path.getPointAtLength(middle).y < y) {
      low = middle;
    } else {
      high = middle;
    }
  }
  return high;
};

/** Five squares showing how much was added and how much was taken away. */
const Diff = ({ added, removed }: { added: number; removed: number }) => {
  const kept = Math.max(Math.round((added / (added + removed)) * 5), 1);
  return (
    <span className="flex items-center gap-2 text-sm tabular-nums">
      <span className="text-emerald-700 dark:text-emerald-400">+{added}</span>
      <span className="text-red-700 dark:text-red-400">-{removed}</span>
      <span aria-hidden className="flex gap-0.5">
        {[0, 1, 2, 3, 4].map((square) => (
          <span
            key={square}
            className={cn(
              "size-2 rounded-[2px]",
              square < kept
                ? "bg-emerald-600 dark:bg-emerald-400"
                : "bg-red-600 dark:bg-red-400"
            )}
          />
        ))}
      </span>
    </span>
  );
};

/** A project told as its git log. A marker walks the branches as you scroll. */
export const History = ({ commits }: { commits: Commit[] }) => {
  const list = React.useRef<HTMLOListElement>(null);
  const walk = React.useRef<SVGPathElement>(null);
  const [rail, setRail] = React.useState<Rail | null>(null);
  const [reached, setReached] = React.useState(0);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    offset: ["start 0.6", "end 0.6"],
    target: list,
  });
  const smooth = useSpring(scrollYProgress, { damping: 34, stiffness: 240 });
  const progress = reduced ? scrollYProgress : smooth;

  React.useEffect(() => {
    const element = list.current;
    if (!element) {
      return;
    }
    const measure = () => {
      const stops = [...element.children].map((item) =>
        item instanceof HTMLElement ? item.offsetTop + DOT : 0
      );
      setRail({
        height: element.offsetHeight,
        main: `M${LANES[0]} ${stops[0]}V${stops.at(-1)}`,
        stops,
        walk: walkOf(commits, stops),
      });
    };
    const sizes = new ResizeObserver(measure);
    sizes.observe(element);
    return () => sizes.disconnect();
  }, [commits]);

  const spot = useTransform(progress, (value) => {
    const path = walk.current;
    if (!path || !rail) {
      return { part: 0, x: LANES[0], y: DOT };
    }
    const length = lengthAt(path, value * rail.height);
    const { x, y } = path.getPointAtLength(length);
    return { part: length / path.getTotalLength(), x, y };
  });
  const x = useTransform(spot, (at) => at.x - 11);
  const y = useTransform(spot, (at) => at.y - 11);
  const drawn = useTransform(spot, ({ part }) => part);

  useMotionValueEvent(y, "change", (top) =>
    setReached(rail?.stops.filter((stop) => stop <= top + 13).length ?? 0)
  );

  return (
    <div className="relative">
      {rail && (
        <svg
          aria-hidden
          width={48}
          height={rail.height}
          fill="none"
          strokeWidth={2}
          strokeLinecap="round"
          className="absolute top-0 left-0 overflow-visible"
        >
          <path d={rail.main} className="stroke-border" />
          <path ref={walk} d={rail.walk} className="stroke-border" />
          <motion.path
            d={rail.walk}
            style={{ pathLength: drawn }}
            className="stroke-[var(--commit)]"
          />
          {commits.map((commit, index) => (
            <rect
              key={commit.hash}
              x={laneOf(commit) - 6}
              y={rail.stops[index] - 6}
              width={12}
              height={12}
              rx={3}
              className={cn(
                "transition-colors duration-300",
                index < reached
                  ? "fill-[var(--commit)] stroke-[var(--commit)]"
                  : "fill-background stroke-border"
              )}
            />
          ))}
          <motion.rect
            x={x}
            y={y}
            width={22}
            height={22}
            rx={6}
            className="fill-[var(--commit)]/15 stroke-[var(--commit)]"
          />
        </svg>
      )}
      <ol ref={list} className="relative grid gap-14 pl-16 sm:gap-20">
        {commits.map((commit, index) => (
          <li
            key={commit.hash}
            className={cn(
              "transition-opacity duration-500",
              index >= reached && "opacity-45"
            )}
          >
            <h3 className="text-2xl leading-7 font-semibold tracking-[-0.03em] text-balance">
              {commit.message}
            </h3>
            <p className="text-muted-foreground mt-2 max-w-prose leading-relaxed text-pretty">
              {commit.body}
            </p>
            <div className="text-muted-foreground mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <span>{commit.date}</span>
              <code className="font-mono">{commit.hash}</code>
              {commit.branch && (
                <span className="inline-flex items-center gap-1">
                  <GitBranchIcon aria-hidden className="size-3.5" />
                  {commit.branch}
                </span>
              )}
              <Diff added={commit.added} removed={commit.removed} />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
};
