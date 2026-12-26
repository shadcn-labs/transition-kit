"use client";

import * as React from "react";

import { CELLS } from "@/registry/templates/dev-portfolio/data";

const COLUMNS = 53;
const ROWS = 9;
const SIZE = 12;
const LONGEST = 13;

/** Letters five squares tall, one binary number per row. */
const LETTERS: Record<string, number[]> = {
  "!": [2, 2, 2, 0, 2],
  "0": [7, 5, 5, 5, 7],
  "1": [2, 6, 2, 2, 7],
  "2": [7, 1, 7, 4, 7],
  "3": [7, 1, 3, 1, 7],
  "4": [5, 5, 7, 1, 1],
  "5": [7, 4, 7, 1, 7],
  "6": [7, 4, 7, 5, 7],
  "7": [7, 1, 2, 2, 2],
  "8": [7, 5, 7, 5, 7],
  "9": [7, 5, 7, 1, 7],
  "?": [7, 1, 3, 0, 2],
  A: [2, 5, 7, 5, 5],
  B: [6, 5, 6, 5, 6],
  C: [3, 4, 4, 4, 3],
  D: [6, 5, 5, 5, 6],
  E: [7, 4, 6, 4, 7],
  F: [7, 4, 6, 4, 4],
  G: [3, 4, 5, 5, 3],
  H: [5, 5, 7, 5, 5],
  I: [7, 2, 2, 2, 7],
  J: [1, 1, 1, 5, 2],
  K: [5, 5, 6, 5, 5],
  L: [4, 4, 4, 4, 7],
  M: [17, 27, 21, 17, 17],
  N: [9, 13, 11, 9, 9],
  O: [2, 5, 5, 5, 2],
  P: [6, 5, 6, 4, 4],
  Q: [2, 5, 5, 6, 3],
  R: [6, 5, 6, 5, 5],
  S: [3, 4, 2, 1, 6],
  T: [7, 2, 2, 2, 2],
  U: [5, 5, 5, 5, 7],
  V: [5, 5, 5, 5, 2],
  W: [17, 17, 21, 27, 17],
  X: [5, 5, 2, 5, 5],
  Y: [5, 5, 2, 2, 2],
  Z: [7, 1, 2, 4, 7],
};

/** Letters are three squares wide, except these. */
const WIDER: Record<string, number> = { M: 5, N: 4, W: 5 };

const speckle = (index: number) => {
  const value = Math.sin(index * 91.7) * 43_758.5453;
  return value - Math.floor(value) > 0.88 ? 1 : 0;
};

const widthOf = (letter: string) => WIDER[letter] ?? 3;

const write = (text: string) => {
  const letters: string[] = [];
  let width = -1;
  for (const letter of text.toUpperCase()) {
    if (width + widthOf(letter) + 1 > COLUMNS) {
      break;
    }
    letters.push(letter);
    width += widthOf(letter) + 1;
  }
  const filled = new Set<number>();
  let left = Math.floor((COLUMNS - width) / 2);
  const span = [left - 1, left + width] as const;
  for (const letter of letters) {
    const wide = widthOf(letter);
    for (const [row, bits] of (LETTERS[letter] ?? []).entries()) {
      for (let bit = 0; bit < wide; bit += 1) {
        if (Math.floor(bits / 2 ** (wide - 1 - bit)) % 2) {
          filled.add((row + 2) * COLUMNS + left + bit);
        }
      }
    }
    left += wide + 1;
  }
  return { filled, span };
};

const SQUARES = Array.from({ length: COLUMNS * ROWS }, (_, index) => index);

/** The end of the page, written in commits. Visitors can type over it or paint on it. */
export const Wall = () => {
  const [text, setText] = React.useState("");
  const [painted, setPainted] = React.useState<ReadonlySet<number>>(new Set());
  const written = React.useMemo(() => write(text || "The end"), [text]);
  const brush = React.useRef<{ last: number } | null>(null);

  const paintAt = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!brush.current) {
      return;
    }
    const box = event.currentTarget.getBoundingClientRect();
    const column = Math.floor(
      ((event.clientX - box.left) / box.width) * COLUMNS
    );
    const row = Math.floor(((event.clientY - box.top) / box.height) * ROWS);
    const cell = row * COLUMNS + column;
    if (
      cell === brush.current.last ||
      column < 0 ||
      row < 0 ||
      column >= COLUMNS ||
      row >= ROWS
    ) {
      return;
    }
    brush.current.last = cell;
    setPainted((cells) => {
      const next = new Set(cells);
      if (!next.delete(cell)) {
        next.add(cell);
      }
      return next;
    });
  };

  return (
    <div>
      <svg
        aria-hidden
        viewBox={`0 0 ${COLUMNS * SIZE} ${ROWS * SIZE}`}
        onPointerDown={(event) => {
          brush.current = { last: -1 };
          paintAt(event);
        }}
        onPointerMove={paintAt}
        onPointerUp={() => {
          brush.current = null;
        }}
        onPointerCancel={() => {
          brush.current = null;
        }}
        onPointerLeave={() => {
          brush.current = null;
        }}
        className="w-full cursor-crosshair touch-pan-y select-none"
      >
        {SQUARES.map((cell) => {
          const column = cell % COLUMNS;
          const row = Math.floor(cell / COLUMNS);
          const filled = written.filled.has(cell) !== painted.has(cell);
          const [from, to] = written.span;
          const quiet = row > 0 && row < 8 && column >= from && column <= to;
          let level = quiet ? 0 : speckle(cell);
          if (filled) {
            level = 4;
          }
          return (
            <rect
              key={cell}
              x={column * SIZE + 1}
              y={row * SIZE + 1}
              width={SIZE - 2}
              height={SIZE - 2}
              rx={2.5}
              style={{
                fill: `var(${CELLS[level]})`,
                transitionDelay: painted.size > 0 ? "0ms" : `${column * 7}ms`,
              }}
              className="transition-[fill] duration-300 motion-reduce:transition-none"
            />
          );
        })}
      </svg>
      <div className="mt-5 flex items-center gap-4">
        <input
          value={text}
          maxLength={LONGEST}
          aria-label="Write something in the squares"
          placeholder="Write over it"
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => setText(event.target.value)}
          className="bg-muted placeholder:text-muted-foreground focus-visible:ring-ring/50 h-10 w-48 rounded-lg px-4 text-base outline-none focus-visible:ring-[3px]"
        />
        {(text || painted.size > 0) && (
          <button
            type="button"
            onClick={() => {
              setText("");
              setPainted(new Set());
            }}
            className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 cursor-pointer rounded-sm font-medium transition-colors outline-none focus-visible:ring-[3px]"
          >
            Start over
          </button>
        )}
      </div>
    </div>
  );
};
