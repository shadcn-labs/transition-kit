"use client";

import {
  MotionConfig,
  useAnimationFrame,
  useReducedMotion,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const STIFFNESS = 130;
const DAMPING = 15;
const REACH_X = 0.17;
const REACH_Y = 0.75;
const PROBE = 100;
const SPACE = 0.32;
const MAX_GAPS = 0.3;

const clamp = (value: number, low = 0, high = 1) =>
  Math.min(high, Math.max(low, value));

interface Spring {
  at: number;
  speed: number;
}

interface Glyph {
  ink: number;
  left: number;
  size: Spring;
}

interface Row {
  cap: number;
  glyphs: Glyph[];
  size: Spring;
}

interface Point {
  x: number;
  y: number;
}

const stepSpring = (spring: Spring, to: number, seconds: number) => {
  spring.speed += (to - spring.at) * STIFFNESS * seconds;
  spring.speed *= Math.exp(-DAMPING * seconds);
  spring.at += spring.speed * seconds;
  return Math.abs(to - spring.at) > 0.0005 || Math.abs(spring.speed) > 0.005;
};

const measureRows = (lines: string[], root: Element): Row[] => {
  const context = document.createElement("canvas").getContext("2d");
  if (!context) {
    return [];
  }
  const { fontFamily, fontWeight } = getComputedStyle(root);
  context.font = `${fontWeight} ${PROBE}px ${fontFamily}`;
  const cap = context.measureText("H").actualBoundingBoxAscent || PROBE * 0.7;
  return lines.map((line) => ({
    cap,
    glyphs: [...line].map((letter) => {
      const box = context.measureText(letter);
      const ink = box.actualBoundingBoxLeft + box.actualBoundingBoxRight;
      return {
        ink: letter === " " ? PROBE * SPACE : Math.max(ink, 1),
        left: letter === " " ? 0 : box.actualBoundingBoxLeft,
        size: { at: 1, speed: 0 },
      };
    }),
    size: { at: 1, speed: 0 },
  }));
};

/** Gaps never take more than a share of the room, or the letters would turn inside out. */
const fitGap = (gap: number, count: number, room: number) =>
  Math.min(gap, (room * MAX_GAPS) / Math.max(count - 1, 1));

const pressAt = (distance: number, reach: number) =>
  Math.exp(-((distance / reach) ** 2));

type ElbowRoomProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Set in capitals. Use `\n` for a new line. */
  text: string;
  /** How much wider the letter under the pointer gets. */
  push?: number;
  /** How much taller its line gets. Only shows with two or more lines. */
  lift?: number;
  /** Space between letters and lines, in pixels. */
  gap?: number;
};

const ElbowRoom = ({
  text,
  push = 2.4,
  lift = 0.9,
  gap = 6,
  className,
  onPointerLeave,
  onPointerMove,
  onPointerDown,
  ref,
  ...props
}: ElbowRoomProps) => {
  const still = useReducedMotion() ?? false;
  const rootRef = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);
  const letters = React.useRef<Map<string, SVGTextElement>>(new Map());
  const rowsRef = React.useRef<Row[]>([]);
  const sizeRef = React.useRef({ height: 0, width: 0 });
  const pointer = React.useRef<Point | null>(null);
  const awake = React.useRef(true);
  const [ready, setReady] = React.useState(false);
  const lines = React.useMemo(() => text.toUpperCase().split("\n"), [text]);

  const paint = React.useCallback(() => {
    const { height, width } = sizeRef.current;
    const rows = rowsRef.current;
    const between = fitGap(gap, rows.length, height);
    const share =
      (height - between * (rows.length - 1)) /
      rows.reduce((sum, row) => sum + row.size.at, 0);
    let y = 0;
    for (const [line, row] of rows.entries()) {
      const tall = share * row.size.at;
      const total = row.glyphs.reduce(
        (sum, glyph) => sum + glyph.ink * glyph.size.at,
        0
      );
      const space = fitGap(gap, row.glyphs.length, width);
      const unit = (width - space * (row.glyphs.length - 1)) / total;
      let x = 0;
      for (const [slot, glyph] of row.glyphs.entries()) {
        const wide = unit * glyph.size.at;
        letters.current
          .get(`${line}-${slot}`)
          ?.setAttribute(
            "transform",
            `matrix(${wide.toFixed(4)} 0 0 ${(tall / row.cap).toFixed(4)} ${(x + glyph.left * wide).toFixed(2)} ${(y + tall).toFixed(2)})`
          );
        x += glyph.ink * wide + space;
      }
      y += tall + between;
    }
  }, [gap]);

  React.useLayoutEffect(() => {
    const { current: root } = rootRef;
    if (!root) {
      return;
    }
    let gone = false;
    const measure = () => {
      if (gone) {
        return;
      }
      rowsRef.current = measureRows(lines, root);
      sizeRef.current = { height: root.clientHeight, width: root.clientWidth };
      paint();
      awake.current = true;
      setReady(true);
    };
    measure();
    const loadFonts = async () => {
      await document.fonts.ready;
      measure();
    };
    void loadFonts();
    const resize = new ResizeObserver(() => {
      sizeRef.current = { height: root.clientHeight, width: root.clientWidth };
      paint();
    });
    resize.observe(root);
    return () => {
      gone = true;
      resize.disconnect();
    };
  }, [lines, paint]);

  React.useEffect(() => {
    awake.current = true;
  }, [lift, push]);

  useAnimationFrame((_, delta) => {
    if (!awake.current || still) {
      return;
    }
    const at = pointer.current;
    const seconds = clamp(delta / 1000, 0.001, 0.04);
    const rows = rowsRef.current;
    let moving = false;
    for (const [line, row] of rows.entries()) {
      const near = at ? pressAt(at.y * rows.length - line - 0.5, REACH_Y) : 0;
      moving = stepSpring(row.size, 1 + near * lift, seconds) || moving;
      const total = row.glyphs.reduce((sum, glyph) => sum + glyph.ink, 0);
      let x = 0;
      for (const glyph of row.glyphs) {
        const middle = (x + glyph.ink / 2) / total;
        const nudge = at ? pressAt(at.x - middle, REACH_X) * near : 0;
        moving = stepSpring(glyph.size, 1 + nudge * push, seconds) || moving;
        x += glyph.ink;
      }
    }
    paint();
    awake.current = moving;
  });

  const lean = (event: React.PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    pointer.current = {
      x: (event.clientX - box.left) / box.width,
      y: (event.clientY - box.top) / box.height,
    };
    awake.current = true;
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={rootRef}
        data-slot="elbow-room"
        {...props}
        onPointerDown={(event) => {
          onPointerDown?.(event);
          lean(event);
        }}
        onPointerMove={(event) => {
          onPointerMove?.(event);
          lean(event);
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          pointer.current = null;
          awake.current = true;
        }}
        className={cn(
          "relative h-72 w-full touch-pan-y font-bold select-none",
          className
        )}
      >
        <span className="sr-only">{text}</span>
        <svg
          aria-hidden="true"
          data-slot="elbow-room-letters"
          className={cn(
            "absolute inset-0 size-full overflow-visible fill-current",
            !ready && "opacity-0"
          )}
        >
          {lines.map((line, row) =>
            [...line].map((letter, slot) => (
              <text
                key={`${row}-${slot}`}
                ref={(node) => {
                  if (node) {
                    letters.current.set(`${row}-${slot}`, node);
                  } else {
                    letters.current.delete(`${row}-${slot}`);
                  }
                }}
                fontSize={PROBE}
                style={{ letterSpacing: 0 }}
              >
                {letter}
              </text>
            ))
          )}
        </svg>
      </div>
    </MotionConfig>
  );
};

export { ElbowRoom };
export type { ElbowRoomProps };
