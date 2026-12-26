"use client";

import { useMotionValueEvent } from "motion/react";
import type { MotionValue } from "motion/react";
import * as React from "react";

import { CELLS } from "@/registry/templates/dev-portfolio/data";

const CELL = 34;
const SPREAD = 1.6;

const levelAt = (column: number, row: number) => {
  const value = Math.sin(column * 12.9898 + row * 78.233) * 43_758.5453;
  const roll = value - Math.floor(value);
  return Math.floor(roll * roll * CELLS.length);
};

/** A screen of contribution squares: they cover it from 0 to 1 and clear it from 1 to 2. */
export const Sweep = ({
  origin,
  turn,
}: {
  origin: { x: number; y: number };
  turn: MotionValue<number>;
}) => {
  const ref = React.useRef<HTMLCanvasElement>(null);

  const draw = React.useCallback(
    (value: number) => {
      const canvas = ref.current;
      const context = canvas?.getContext("2d");
      if (!canvas || !context) {
        return;
      }
      const ratio = Math.min(devicePixelRatio, 2);
      const { innerHeight: height, innerWidth: width } = window;
      if (canvas.width !== Math.round(width * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      const style = getComputedStyle(canvas);
      const paper = style.getPropertyValue("--background");
      const colors = CELLS.map((cell) => style.getPropertyValue(cell));
      const reach = Math.hypot(
        Math.max(origin.x, width - origin.x),
        Math.max(origin.y, height - origin.y)
      );
      const clearing = value > 1;
      const time = (clearing ? value - 1 : value) * SPREAD;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      for (let row = 0; row * CELL < height; row += 1) {
        for (let column = 0; column * CELL < width; column += 1) {
          const x = (column + 0.5) * CELL;
          const y = (row + 0.5) * CELL;
          const far = Math.hypot(x - origin.x, y - origin.y) / reach;
          const local = Math.min(Math.max((time - far) / (SPREAD - 1), 0), 1);
          const size = clearing ? 1 - local : local;
          if (size > 0) {
            const outer = (CELL + 1) * size;
            const inner = (CELL - 6) * size;
            context.fillStyle = paper;
            context.fillRect(x - outer / 2, y - outer / 2, outer, outer);
            context.fillStyle = colors[levelAt(column, row)];
            context.beginPath();
            context.roundRect(
              x - inner / 2,
              y - inner / 2,
              inner,
              inner,
              6 * size
            );
            context.fill();
          }
        }
      }
    },
    [origin]
  );

  useMotionValueEvent(turn, "change", draw);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-30 size-full"
    />
  );
};
