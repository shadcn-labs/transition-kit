"use client";

import { Minus, Plus, Shuffle } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { NumberFlip } from "@/registry/ui/number-flip";

const formats = {
  compact: {
    compactDisplay: "short",
    currency: "USD",
    maximumFractionDigits: 1,
    notation: "compact",
    style: "currency",
  },
  currency: { currency: "USD", style: "currency" },
} satisfies Record<string, Intl.NumberFormatOptions>;

type FormatName = keyof typeof formats;

const round = (value: number) => Math.max(0, Math.round(value * 100) / 100);

export const NumberFlipDemo = () => {
  const [revenue, setRevenue] = React.useState(48_219.5);
  const [customers, setCustomers] = React.useState(1287);
  const [mode, setMode] = React.useState<FormatName>("currency");

  const change = (delta: number) => {
    setRevenue((value) => round(value + delta));
    setCustomers((value) => Math.max(0, value + Math.sign(delta)));
  };

  return (
    <div className="@container w-full max-w-sm">
      <div className="border-border/60 bg-muted/50 rounded-[14px] border p-[3px]">
        <div className="border-border/60 bg-card text-card-foreground rounded-[10px] border shadow-xs p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-muted-foreground text-sm font-medium">
              Monthly revenue
            </p>
            <div
              role="radiogroup"
              aria-label="Number format"
              className="bg-muted inline-flex h-7 rounded-md p-0.5 text-xs dark:bg-background dark:ring-1 dark:ring-border"
            >
              {(Object.keys(formats) as FormatName[]).map((option) => (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={mode === option}
                  onClick={() => setMode(option)}
                  className={cn(
                    "text-muted-foreground cursor-pointer rounded-[5px] px-2 font-medium capitalize outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                    mode === option &&
                      "bg-background border-border/60 text-foreground border shadow-[0_1px_2px_rgb(0_0_0/0.06)] dark:border-transparent dark:bg-accent dark:shadow-none"
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
          <NumberFlip
            value={revenue}
            format={formats[mode]}
            stagger
            className="mt-3 text-4xl font-semibold tracking-tight tabular-nums @sm:text-5xl"
          />
          <p className="text-muted-foreground border-border/60 mt-3 border-t pt-3 text-xs">
            <NumberFlip
              value={customers}
              className="text-foreground font-medium"
            />{" "}
            paying customers
          </p>
        </div>
        <div className="grid grid-cols-3 gap-1 p-1 pt-1.5">
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-foreground h-7 rounded-md text-xs"
            onClick={() => change(-249.99)}
          >
            <Minus />
            249.99
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-foreground h-7 rounded-md text-xs"
            onClick={() => change(1250)}
          >
            <Plus />
            1,250
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-foreground h-7 rounded-md text-xs"
            onClick={() => {
              setRevenue(round(5000 + Math.random() * 995_000));
              setCustomers(Math.round(100 + Math.random() * 9900));
            }}
          >
            <Shuffle />
            Random
          </Button>
        </div>
      </div>
    </div>
  );
};
