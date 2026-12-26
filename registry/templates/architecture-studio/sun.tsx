"use client";

import { useMotionValueEvent, useScroll } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { FOCUS, GUTTER } from "@/registry/templates/architecture-studio/layout";

type Point = [x: number, y: number];

interface Block {
  x: number;
  y: number;
  /** Height of the underside above the ground. */
  base: number;
  width: number;
  depth: number;
  height: number;
}

/** Drawn back to front. */
const HOUSE: Block[] = [
  { base: 0, depth: 90, height: 78, width: 250, x: -170, y: -120 },
  { base: 78, depth: 104, height: 66, width: 150, x: -150, y: -126 },
  { base: 0, depth: 170, height: 78, width: 96, x: -170, y: -30 },
];
const TREE = { crown: 118, radius: 58, x: 22, y: 62 };

const HOURS = { end: 20.5, start: 5.5 };
const NOTES = [
  { from: 0, text: "First light reaches the bedrooms." },
  { from: 9, text: "The courtyard warms. Breakfast moves outside." },
  { from: 12, text: "Shortest shadows. The tree keeps the glass cool." },
  { from: 15.5, text: "Low sun crosses the living room floor." },
  { from: 18.5, text: "The sun leaves the kitchen. Lamps come on." },
];

const iso = (x: number, y: number, z = 0): Point => [
  (x - y) * 0.866,
  (x + y) * 0.5 - z,
];
const toPath = (points: Point[]) =>
  `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;

const hull = (points: Point[]) => {
  const sorted = points.toSorted((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: Point[]) => {
    const kept: Point[] = [];
    for (const point of list) {
      while (kept.length > 1) {
        const [a, b] = kept.slice(-2);
        const turn =
          (b[0] - a[0]) * (point[1] - a[1]) - (b[1] - a[1]) * (point[0] - a[0]);
        if (turn > 0) {
          break;
        }
        kept.pop();
      }
      kept.push(point);
    }
    return kept.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.toReversed())];
};

const blend = (from: Point | number[], to: number[], amount: number) =>
  `rgb(${from.map((value, index) => Math.round(value + (to[index] - value) * amount)).join(" ")})`;

const sunAt = (hour: number) => {
  const day = (hour - HOURS.start) / (HOURS.end - HOURS.start);
  const height = Math.sin(day * Math.PI);
  const across = -Math.cos(day * Math.PI);
  const behind = -0.5;
  const length = Math.hypot(across, behind) * Math.SQRT2;
  return {
    day,
    direction: [
      (across + behind) / length,
      (behind - across) / length,
    ] as Point,
    height,
    reach: Math.min(1.05 / Math.max(height, 0.01), 3.4),
    warmth: 1 - Math.min(height / 0.55, 1),
  };
};

const formatHour = (hour: number) => {
  const minutes = Math.round((hour * 60) / 5) * 5;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
};

const House = ({ hour }: { hour: number }) => {
  const { direction, height, reach, warmth } = sunAt(hour);
  const cast = (x: number, y: number, z: number): Point =>
    iso(x - direction[0] * z * reach, y - direction[1] * z * reach);
  const lit = 0.35 + 0.65 * Math.min(height * 1.6, 1);
  const face = (amount: number) =>
    blend(
      [47, 62, 55],
      warmth > 0.35 ? [255, 226, 196] : [250, 250, 244],
      Math.min(amount, 1) * lit
    );
  const right = 0.3 + 0.7 * Math.max(direction[0], 0) * (1 - height * 0.4);
  const left = 0.3 + 0.7 * Math.max(direction[1], 0) * (1 - height * 0.4);
  const glow = blend([70, 92, 88], [255, 196, 104], Math.min(warmth * 1.3, 1));
  const [treeX, treeY] = iso(TREE.x, TREE.y);
  const [shadeX, shadeY] = cast(TREE.x, TREE.y, TREE.crown);

  return (
    <svg
      aria-hidden
      viewBox="-300 -420 600 540"
      className="pointer-events-none absolute inset-0 size-full overflow-visible max-md:-translate-y-10"
    >
      <g fill="#142019" opacity={0.16 + 0.24 * Math.min(height * 2.2, 1)}>
        {HOUSE.map((block) => {
          const corners: Point[] = [
            [block.x, block.y],
            [block.x + block.width, block.y],
            [block.x + block.width, block.y + block.depth],
            [block.x, block.y + block.depth],
          ];
          return (
            <path
              key={`${block.x},${block.y}`}
              d={toPath(
                hull(
                  corners.flatMap(([x, y]) => [
                    cast(x, y, block.base),
                    cast(x, y, block.base + block.height),
                  ])
                )
              )}
            />
          );
        })}
        <path
          d={toPath([
            [treeX - 4, treeY],
            [treeX + 4, treeY],
            [shadeX + 4, shadeY],
            [shadeX - 4, shadeY],
          ])}
        />
        <ellipse
          cx={shadeX}
          cy={shadeY}
          rx={TREE.radius * 1.05}
          ry={TREE.radius * 0.6}
        />
      </g>
      {HOUSE.map(({ base, depth, height: tall, width, x, y }) => {
        const top = base + tall;
        const east = x + width;
        const south = y + depth;
        const panes = Math.floor(width / 34);
        const paneSpan = (width - 16) / panes;
        const paneTop = top - tall * 0.2;
        const paneBase = base + tall * 0.16;
        return (
          <g
            key={`${x},${y}`}
            stroke="#142019"
            strokeWidth={0.8}
            strokeLinejoin="round"
          >
            <path
              fill={face(0.55 + height * 0.5)}
              d={toPath([
                iso(x, y, top),
                iso(east, y, top),
                iso(east, south, top),
                iso(x, south, top),
              ])}
            />
            <path
              fill={face(right)}
              d={toPath([
                iso(east, y, base),
                iso(east, south, base),
                iso(east, south, top),
                iso(east, y, top),
              ])}
            />
            <path
              fill={face(left)}
              d={toPath([
                iso(x, south, base),
                iso(east, south, base),
                iso(east, south, top),
                iso(x, south, top),
              ])}
            />
            {Array.from({ length: panes }, (_, index) => {
              const from = x + 8 + index * paneSpan + 3;
              const to = from + paneSpan - 6;
              return (
                <path
                  key={from}
                  fill={glow}
                  d={toPath([
                    iso(from, south, paneBase),
                    iso(to, south, paneBase),
                    iso(to, south, paneTop),
                    iso(from, south, paneTop),
                  ])}
                />
              );
            })}
            <path
              fill={glow}
              d={toPath([
                iso(east, y + 12, paneBase),
                iso(east, south - 12, paneBase),
                iso(east, south - 12, paneTop),
                iso(east, y + 12, paneTop),
              ])}
            />
          </g>
        );
      })}
      <g stroke="#142019" strokeWidth={0.8}>
        <path
          d={`M${treeX} ${treeY}V${treeY - TREE.crown}`}
          strokeWidth={5}
          strokeLinecap="round"
        />
        {[
          [0, 0, 1],
          [-26, 16, 0.62],
          [28, 12, 0.66],
          [6, -30, 0.6],
        ].map(([x, y, scale]) => (
          <circle
            key={`${x},${y}`}
            cx={treeX + x}
            cy={treeY - TREE.crown + y}
            r={TREE.radius * scale}
            fill={blend([38, 62, 48], [142, 168, 122], lit)}
            fillOpacity={0.92}
          />
        ))}
      </g>
    </svg>
  );
};

/** Drag the sun, or scroll past, and the shadows follow the hour. */
export const SunStudy = () => {
  const ref = React.useRef<HTMLElement>(null);
  const [hour, setHour] = React.useState(9);
  const held = React.useRef(false);
  const taken = React.useRef(false);
  const { scrollYProgress } = useScroll({
    offset: ["start 80%", "end 20%"],
    target: ref,
  });

  useMotionValueEvent(scrollYProgress, "change", (value) => {
    if (!taken.current) {
      setHour(7 + value * 11);
    }
  });

  const move = (next: number) => {
    taken.current = true;
    setHour(Math.min(Math.max(next, HOURS.start + 0.25), HOURS.end - 0.25));
  };
  const follow = (event: React.PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const share = (event.clientX - box.left) / box.width;
    move(HOURS.start + ((share - 0.06) / 0.88) * (HOURS.end - HOURS.start));
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    const steps: Record<string, number> = {
      ArrowDown: -0.25,
      ArrowLeft: -0.25,
      ArrowRight: 0.25,
      ArrowUp: 0.25,
      PageDown: -2,
      PageUp: 2,
    };
    if (event.key in steps) {
      event.preventDefault();
      move(hour + steps[event.key]);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      move(event.key === "Home" ? HOURS.start : HOURS.end);
    }
  };

  const { day, height, warmth } = sunAt(hour);
  const note = NOTES.findLast(({ from }) => hour >= from)?.text ?? "";

  return (
    <section
      ref={ref}
      aria-labelledby="sun-title"
      className={cn("pb-24 md:pb-36", GUTTER)}
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <h2
          id="sun-title"
          className="max-w-2xl text-3xl leading-[1.05] font-medium tracking-[-0.04em] text-balance md:text-5xl"
        >
          We draw the sun before the walls.
        </h2>
        <p className="text-muted-foreground text-sm">
          Drag the sun through a day in May.
        </p>
      </div>
      <div
        onPointerDown={(event) => {
          held.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          follow(event);
        }}
        onPointerMove={(event) => {
          if (held.current) {
            follow(event);
          }
        }}
        onPointerUp={() => {
          held.current = false;
        }}
        onPointerCancel={() => {
          held.current = false;
        }}
        className="relative aspect-[4/5] cursor-grab touch-pan-y overflow-hidden select-none active:cursor-grabbing md:aspect-[16/8]"
        style={{
          background: `linear-gradient(${blend([196, 210, 208], [92, 104, 116], warmth)}, ${blend([222, 227, 216], [214, 176, 142], warmth * 0.9)})`,
        }}
      >
        <svg
          aria-hidden
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full text-[#142019]"
        >
          <path
            d={`M${Array.from({ length: 41 }, (_, index) => `${6 + index * 2.2} ${58 - Math.sin((index / 40) * Math.PI) * 48}`).join("L")}`}
            fill="none"
            stroke="currentColor"
            strokeDasharray="2 6"
            strokeOpacity={0.5}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <div
          role="slider"
          tabIndex={0}
          aria-label="Time of day"
          aria-valuemin={HOURS.start}
          aria-valuemax={HOURS.end}
          aria-valuenow={Number(hour.toFixed(2))}
          aria-valuetext={`${formatHour(hour)}. ${note}`}
          onKeyDown={onKeyDown}
          className={cn(
            "absolute size-12 -translate-x-1/2 -translate-y-1/2 rounded-full md:size-16",
            FOCUS
          )}
          style={{
            background: blend([255, 250, 224], [255, 148, 84], warmth),
            boxShadow: `0 0 ${40 + height * 60}px ${10 + height * 18}px rgb(255 224 160 / 0.55)`,
            left: `${6 + day * 88}%`,
            top: `${58 - height * 48}%`,
          }}
        />
        <House hour={hour} />
        <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-end justify-between gap-6 text-[#142019] md:inset-x-6 md:bottom-5">
          <span className="text-5xl leading-none font-medium tracking-[-0.05em] tabular-nums md:text-8xl">
            {formatHour(hour)}
          </span>
          <span className="max-w-[13rem] text-right text-sm leading-snug font-medium text-pretty">
            {note}
          </span>
        </div>
      </div>
    </section>
  );
};
