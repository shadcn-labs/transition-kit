"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import { CONTRIBUTIONS, WEEKS } from "@/registry/templates/linework/data";

const CELL_SIZE = 12;
const INK = [0.07, 0.25, 0.45, 0.7, 1];
const TOTAL = CONTRIBUTIONS.reduce((sum, { count }) => sum + count, 0);

const levelOf = (count: number) =>
  count === 0 ? 0 : Math.min(Math.ceil(count / 5), 4);

const describe = ({ count, date }: (typeof CONTRIBUTIONS)[number]) => {
  const day = new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
  return `${count || "No"} ${count === 1 ? "contribution" : "contributions"} on ${day}`;
};

/** A year of contributions. Point at a day to read it. */
export const Graph = () => {
  const [day, setDay] = React.useState<number | null>(null);

  return (
    <div className="px-4 py-8 sm:px-8">
      <svg
        role="img"
        aria-label={`${TOTAL.toLocaleString("en-US")} contributions in the last year`}
        viewBox={`0 0 ${WEEKS * CELL_SIZE - 2} ${7 * CELL_SIZE - 2}`}
        onPointerLeave={() => setDay(null)}
        className="w-full"
      >
        {CONTRIBUTIONS.map(({ count, date }, index) => (
          <rect
            key={date}
            x={Math.floor(index / 7) * CELL_SIZE}
            y={(index % 7) * CELL_SIZE}
            width={CELL_SIZE - 2}
            height={CELL_SIZE - 2}
            rx={2}
            fill="currentColor"
            fillOpacity={INK[levelOf(count)]}
            onPointerEnter={() => setDay(index)}
            className={cn(
              "transition-opacity duration-200",
              day !== null && day !== index && "opacity-50"
            )}
          />
        ))}
      </svg>
      <p className="text-muted-foreground mt-4 text-sm tabular-nums">
        {day === null
          ? `${TOTAL.toLocaleString("en-US")} contributions this year`
          : describe(CONTRIBUTIONS[day])}
      </p>
    </div>
  );
};
