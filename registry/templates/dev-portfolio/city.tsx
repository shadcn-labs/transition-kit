"use client";

import { animate, useInView, useReducedMotion } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import {
  CONTRIBUTIONS,
  CELLS,
  WEEKS,
  levelOf,
} from "@/registry/templates/dev-portfolio/data";
import type { Day } from "@/registry/templates/dev-portfolio/data";
import { FOCUS } from "@/registry/templates/dev-portfolio/layout";

const GAP = 0.2;
const TALLEST = 6;
const YAW = -0.5;
const PITCH = 0.58;
const LABELS = 22;
const HIGHEST = Math.max(...CONTRIBUTIONS.map(({ count }) => count));
const TOTAL = CONTRIBUTIONS.reduce((sum, { count }) => sum + count, 0);

const formatDay = ({ count, date }: Day) => {
  const day = new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
  if (count === 0) {
    return `Nothing on ${day}`;
  }
  return `${count} ${count === 1 ? "commit" : "commits"} on ${day}`;
};

const monthOf = (date: string) =>
  new Date(date).toLocaleDateString("en-GB", {
    month: "short",
    timeZone: "UTC",
  });

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);

/** Everything the drawing eases between, kept out of React's state. */
interface Scene {
  dim: number[];
  /** Index of the day under the pointer. */
  hot: number;
  /** 0 is the flat graph, 1 is the city. */
  rise: number;
  yaw: number;
}

const paint = (canvas: HTMLCanvasElement, scene: Scene) => {
  const context = canvas.getContext("2d");
  const { clientHeight: height, clientWidth: width } = canvas;
  if (!context || !width) {
    return [];
  }
  const ratio = Math.min(devicePixelRatio, 2);
  if (
    canvas.width !== Math.round(width * ratio) ||
    canvas.height !== Math.round(height * ratio)
  ) {
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
  }
  const style = getComputedStyle(canvas);
  const paper = style.getPropertyValue("--background");
  const ink = style.getPropertyValue("--foreground");
  const colors = CELLS.map((cell) => style.getPropertyValue(cell));
  const weeks = width < 480 ? WEEKS / 2 : WEEKS;
  const first = (WEEKS - weeks) * 7;

  const { rise } = scene;
  const yaw = scene.yaw * rise;
  const pitch = Math.PI / 2 + (PITCH - Math.PI / 2) * rise;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const tilt = Math.sin(pitch);
  const lift = Math.cos(pitch);
  const wide = weeks * Math.abs(cos) + 7 * Math.abs(sin);
  const deep = (weeks * Math.abs(sin) + 7 * Math.abs(cos)) * tilt;
  const roof = TALLEST * lift * 0.75;
  const labels = LABELS * (1 - rise);
  const unit = Math.min(width / wide, (height - labels) / (deep + roof));
  const middle = labels + (height - labels + roof * unit) / 2;

  const place = (x: number, z: number, up: number) => {
    const left = x - weeks / 2;
    const near = z - 3.5;
    return [
      width / 2 + (left * cos - near * sin) * unit,
      middle + ((left * sin + near * cos) * tilt - up * lift) * unit,
    ] as const;
  };

  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  context.lineJoin = "round";

  if (rise < 1) {
    context.globalAlpha = (1 - rise) * 0.6;
    context.fillStyle = ink;
    context.font = `12px ${style.fontFamily}`;
    let last = "";
    for (let week = 0; week < weeks - 2; week += 1) {
      const month = monthOf(CONTRIBUTIONS[first + week * 7 + 6].date);
      if (month !== last) {
        const [x, y] = place(week + GAP / 2, 0, 0);
        context.fillText(month, x, y - 8);
        last = month;
      }
    }
  }

  const boxes = CONTRIBUTIONS.slice(first).map((day, index) => {
    const week = Math.floor(index / 7);
    const weekday = index % 7;
    return {
      day,
      depth: (week - weeks / 2) * sin + (weekday - 3) * cos,
      index: first + index,
      week,
      weekday,
    };
  });
  boxes.sort((a, b) => a.depth - b.depth);

  const fill = (
    points: (readonly [number, number])[],
    color: string,
    shade: number,
    show: number
  ) => {
    const path = new Path2D();
    for (const [x, y] of points) {
      path.lineTo(x, y);
    }
    path.closePath();
    for (const [layer, amount] of [
      [paper, 1],
      [color, show],
      ["#000", shade * show],
    ] as const) {
      context.globalAlpha = amount;
      context.fillStyle = layer;
      context.fill(path);
    }
    return path;
  };

  return boxes.map(({ day, index, week, weekday }) => {
    const hot = scene.hot === index;
    const grown = clamp(rise * 2 - week / weeks);
    const eased = 1 - (1 - grown) ** 3;
    const up =
      (0.12 + (day.count / HIGHEST) ** 0.85 * TALLEST) * eased +
      (hot ? 0.5 * rise : 0);
    const inset = hot && rise < 0.5 ? 0.02 : GAP / 2;
    const [x0, x1] = [week + inset, week + 1 - inset];
    const [z0, z1] = [weekday + inset, weekday + 1 - inset];
    const corners = [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ] as const;
    const color = hot ? ink : colors[levelOf(day.count)];
    const show = scene.dim[week + WEEKS - weeks];

    const paths: Path2D[] = [];
    const facing = [-cos, sin, cos, -sin];
    if (rise > 0.01) {
      for (let side = 0; side < 4; side += 1) {
        if (facing[side] > 0.001) {
          const [ax, az] = corners[side];
          const [bx, bz] = corners[(side + 1) % 4];
          const across = side % 2 === 1;
          paths.push(
            fill(
              [
                place(ax, az, 0),
                place(bx, bz, 0),
                place(bx, bz, up),
                place(ax, az, up),
              ],
              color,
              across ? 0.36 : 0.18,
              show
            )
          );
        }
      }
    }
    paths.push(
      fill(
        corners.map(([x, z]) => place(x, z, up)),
        color,
        0,
        show
      )
    );
    return { index, paths };
  });
};

const VIEWS = [
  { label: "City", rise: 1 },
  { label: "Graph", rise: 0 },
];

/** A year of commits as a graph that stands up into a city. Drag to walk around it. */
export const City = ({
  range,
}: {
  /** First and last week to light up. The rest fade back. */
  range: [number, number] | null;
}) => {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const seen = useInView(ref, { amount: 0.6, once: true });
  const [city, setCity] = React.useState(true);
  const [hot, setHot] = React.useState(-1);
  const scene = React.useRef<Scene>({
    dim: Array.from({ length: WEEKS }, () => 1),
    hot: -1,
    rise: 0,
    yaw: YAW,
  });
  const boxes = React.useRef<{ index: number; paths: Path2D[] }[]>([]);
  const drag = React.useRef<{ x: number; yaw: number } | null>(null);

  const redraw = React.useCallback(() => {
    if (ref.current) {
      boxes.current = paint(ref.current, scene.current);
    }
  }, []);

  React.useEffect(() => {
    const canvas = ref.current;
    if (!canvas) {
      return;
    }
    const sizes = new ResizeObserver(redraw);
    const themes = new MutationObserver(redraw);
    sizes.observe(canvas);
    themes.observe(document.documentElement, { attributeFilter: ["class"] });
    return () => {
      sizes.disconnect();
      themes.disconnect();
    };
  }, [redraw]);

  React.useEffect(() => {
    if (!seen) {
      return;
    }
    const controls = animate(scene.current.rise, city ? 1 : 0, {
      duration: reduced ? 0 : 1.5,
      ease: [0.3, 0, 0.1, 1],
      onUpdate: (value) => {
        scene.current.rise = value;
        redraw();
      },
    });
    return () => controls.stop();
  }, [city, redraw, reduced, seen]);

  const from = range?.[0];
  const to = range?.[1];
  React.useEffect(() => {
    const start = [...scene.current.dim];
    const controls = animate(0, 1, {
      duration: reduced ? 0 : 0.35,
      onUpdate: (value) => {
        scene.current.dim = start.map((dim, week) => {
          const lit =
            from === undefined ||
            to === undefined ||
            (week >= from && week <= to);
          return dim + ((lit ? 1 : 0.12) - dim) * value;
        });
        redraw();
      },
    });
    return () => controls.stop();
  }, [from, redraw, reduced, to]);

  const point = (index: number) => {
    if (index !== scene.current.hot) {
      scene.current.hot = index;
      setHot(index);
      redraw();
    }
  };

  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = event.currentTarget;
    if (drag.current) {
      const yaw = drag.current.yaw - (event.clientX - drag.current.x) / 260;
      scene.current.yaw = Math.min(Math.max(yaw, -0.95), 0.95);
      redraw();
      return;
    }
    const context = canvas.getContext("2d");
    const box = canvas.getBoundingClientRect();
    const ratio = canvas.width / box.width;
    const x = (event.clientX - box.left) * ratio;
    const y = (event.clientY - box.top) * ratio;
    point(
      boxes.current.findLast(({ paths }) =>
        paths.some((path) => context?.isPointInPath(path, x, y))
      )?.index ?? -1
    );
  };

  return (
    <div>
      <canvas
        ref={ref}
        role="img"
        aria-label={`${TOTAL.toLocaleString("en-US")} commits in the last year`}
        onPointerDown={(event) => {
          if (city && event.pointerType !== "touch") {
            event.currentTarget.setPointerCapture(event.pointerId);
          }
          if (city) {
            drag.current = { x: event.clientX, yaw: scene.current.yaw };
            point(-1);
          }
        }}
        onPointerMove={onPointerMove}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onPointerLeave={() => {
          drag.current = null;
          point(-1);
        }}
        className={cn(
          "block w-full touch-pan-y transition-[height] duration-700 ease-[cubic-bezier(0.3,0,0.1,1)] select-none motion-reduce:transition-none",
          city
            ? "h-52 cursor-grab active:cursor-grabbing sm:h-[26rem]"
            : "h-32 sm:h-44"
        )}
      />
      <div className="mt-5 flex items-center justify-between gap-4">
        <p className="text-muted-foreground tabular-nums">
          {hot < 0 ? (
            <>
              <span className="text-foreground font-medium">
                {TOTAL.toLocaleString("en-US")}
              </span>{" "}
              commits this year
            </>
          ) : (
            formatDay(CONTRIBUTIONS[hot])
          )}
        </p>
        <div className="bg-muted flex shrink-0 rounded-lg p-1">
          {VIEWS.map(({ label, rise }) => (
            <button
              key={label}
              type="button"
              aria-pressed={city === (rise === 1)}
              onClick={() => setCity(rise === 1)}
              className={cn(
                "text-muted-foreground hover:text-foreground aria-pressed:bg-background aria-pressed:text-foreground h-8 cursor-pointer rounded-md px-3 text-sm font-medium transition-colors",
                FOCUS
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
