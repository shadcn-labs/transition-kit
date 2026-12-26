"use client";

import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { WORDS } from "@/registry/templates/front-page/data";
import { FOCUS } from "@/registry/templates/front-page/layout";
import { HEADLINE } from "@/registry/templates/front-page/type";

type Word = (typeof WORDS)[number];

const keyOf = (row: number, column: number) => `${row}-${column}`;

const cellsOf = (word: Word) =>
  [...word.answer].map((letter, index) => {
    const row = word.row + (word.direction === "down" ? index : 0);
    const column = word.column + (word.direction === "across" ? index : 0);
    return { column, key: keyOf(row, column), letter, row };
  });

const ANSWERS = new Map(
  WORDS.flatMap((word) =>
    cellsOf(word).map(({ key, letter }) => [key, letter] as const)
  )
);
const CELLS = WORDS.flatMap(cellsOf);
const ROWS = Math.max(...CELLS.map(({ row }) => row)) + 1;
const COLUMNS = Math.max(...CELLS.map(({ column }) => column)) + 1;
const SQUARES = Array.from({ length: ROWS * COLUMNS }, (_, index) => {
  const row = Math.floor(index / COLUMNS);
  const column = index % COLUMNS;
  return { column, key: keyOf(row, column), row };
});

const NUMBERS = new Map<string, number>();
for (const { key } of SQUARES) {
  if (WORDS.some((word) => keyOf(word.row, word.column) === key)) {
    NUMBERS.set(key, NUMBERS.size + 1);
  }
}

const numberOf = (word: Word) => NUMBERS.get(keyOf(word.row, word.column));

const ARROWS: Record<string, [number, number]> = {
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
  ArrowUp: [-1, 0],
};

/** A real crossword. Finish it and the editor stamps it. */
export const Crossword = () => {
  const squares = React.useRef(new Map<string, HTMLInputElement>());
  const [letters, setLetters] = React.useState<Record<string, string>>({});
  const [current, setCurrent] = React.useState<Word>(WORDS[0]);
  const solved = [...ANSWERS].every(([key, letter]) => letters[key] === letter);
  const lit = new Set(cellsOf(current).map(({ key }) => key));

  const move = (key: string, step: number) => {
    const cells = cellsOf(current);
    const at = cells.findIndex((cell) => cell.key === key);
    const next = cells[at + step];
    if (at !== -1 && next) {
      squares.current.get(next.key)?.focus();
    }
  };

  const choose = (key: string, swap = false) => {
    const through = WORDS.filter((word) =>
      cellsOf(word).some((cell) => cell.key === key)
    );
    if (!through.includes(current)) {
      setCurrent(through[0]);
    } else if (swap && through.length > 1) {
      setCurrent(through[(through.indexOf(current) + 1) % through.length]);
    }
  };

  const onKeyDown = (
    event: React.KeyboardEvent<HTMLInputElement>,
    square: (typeof SQUARES)[number]
  ) => {
    const arrow = ARROWS[event.key];
    if (arrow) {
      event.preventDefault();
      const next = keyOf(square.row + arrow[0], square.column + arrow[1]);
      squares.current.get(next)?.focus();
    } else if (event.key === "Backspace" && !letters[square.key]) {
      event.preventDefault();
      move(square.key, -1);
    }
  };

  const help = () => {
    const missing = [
      ...cellsOf(current),
      ...[...ANSWERS].map(([key, letter]) => ({ key, letter })),
    ].find(({ key, letter }) => letters[key] !== letter);
    if (missing) {
      setLetters((typed) => ({ ...typed, [missing.key]: missing.letter }));
    }
  };

  return (
    <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[1.1fr_1fr]">
      <div className="relative">
        <div
          role="group"
          aria-label="Crossword"
          className="bg-foreground border-foreground grid gap-px border-2"
          style={{ gridTemplateColumns: `repeat(${COLUMNS}, minmax(0, 1fr))` }}
        >
          {SQUARES.map((square) => {
            const { key } = square;
            if (!ANSWERS.has(key)) {
              return <span key={key} className="aspect-square" />;
            }
            return (
              <span
                key={key}
                className={cn(
                  "relative aspect-square transition-colors",
                  lit.has(key) ? "bg-[#f6f3ea]" : "bg-background"
                )}
              >
                <span className="absolute top-0.5 left-1 text-sm leading-none md:top-1 md:left-1.5 md:text-base">
                  {NUMBERS.get(key)}
                </span>
                <input
                  ref={(node) => {
                    if (node) {
                      squares.current.set(key, node);
                    } else {
                      squares.current.delete(key);
                    }
                  }}
                  aria-label={`Row ${square.row + 1}, column ${square.column + 1}`}
                  autoCapitalize="characters"
                  autoComplete="off"
                  value={letters[key] ?? ""}
                  onChange={(event) => {
                    const typed = event.target.value
                      .toUpperCase()
                      .replaceAll(/[^A-Z]/gu, "")
                      .slice(-1);
                    setLetters((before) => ({ ...before, [key]: typed }));
                    if (typed) {
                      move(key, 1);
                    }
                  }}
                  onFocus={() => choose(key)}
                  onPointerDown={(event) => {
                    if (document.activeElement === event.currentTarget) {
                      choose(key, true);
                    }
                  }}
                  onKeyDown={(event) => onKeyDown(event, square)}
                  className={cn(
                    "absolute inset-0 size-full bg-transparent pt-1 text-center font-semibold text-[clamp(1.5rem,5vw,3.25rem)] uppercase caret-transparent focus-visible:ring-inset",
                    FOCUS
                  )}
                />
              </span>
            );
          })}
        </div>
        <AnimatePresence>
          {solved && (
            <motion.div
              initial={{ opacity: 0, rotate: -4, scale: 2.4 }}
              animate={{ opacity: 1, rotate: -14, scale: 1 }}
              transition={{ bounce: 0.3, duration: 0.45, type: "spring" }}
              className="pointer-events-none absolute inset-0 grid place-items-center"
            >
              <span
                className={cn(
                  HEADLINE,
                  "border-8 border-double border-[var(--spot)] bg-[#f6f3ea]/85 px-6 py-3 text-5xl text-[var(--spot)] md:text-7xl"
                )}
              >
                Hired!
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="flex flex-col gap-6">
        {(["across", "down"] as const).map((direction) => (
          <div key={direction}>
            <h3 className={cn(HEADLINE, "text-2xl capitalize")}>{direction}</h3>
            <ol className="border-foreground mt-2 border-t">
              {WORDS.filter((word) => word.direction === direction).map(
                (word) => (
                  <li key={word.answer}>
                    <button
                      type="button"
                      aria-pressed={current === word}
                      onClick={() => {
                        setCurrent(word);
                        squares.current
                          .get(keyOf(word.row, word.column))
                          ?.focus();
                      }}
                      className={cn(
                        "flex w-full gap-3 px-2 py-1.5 text-left text-lg leading-tight transition-colors aria-pressed:bg-[#f6f3ea]",
                        FOCUS
                      )}
                    >
                      <span className="w-5 shrink-0">{numberOf(word)}</span>
                      {word.clue}
                    </button>
                  </li>
                )
              )}
            </ol>
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={help}
            disabled={solved}
            className={cn(
              "bg-foreground text-background px-4 pt-2 pb-1.5 text-xl transition-colors enabled:hover:bg-[var(--spot)] disabled:opacity-50",
              FOCUS
            )}
          >
            Give me a letter
          </button>
          <p aria-live="polite" className="text-xl">
            {solved ? "All correct. You'd fit in here." : ""}
          </p>
        </div>
      </div>
    </div>
  );
};
