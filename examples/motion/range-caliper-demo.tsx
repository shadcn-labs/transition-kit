"use client";

import { useState } from "react";

import { RangeCaliper } from "@/registry/motion/range-caliper";

const START = Date.UTC(2026, 9, 26);
const DAY = 86_400_000;

const DATA = Array.from({ length: 60 }, (_, index) => {
  const launch = 5200 / (1 + Math.exp(-(index - 34) / 2.6));
  const outage = 2300 * Math.exp(-((index - 21) ** 2) / 14);
  const week = Math.sin((index / 7) * Math.PI * 2) * 420;
  const drift = Math.sin(index * 1.7) * 160 + Math.sin(index * 0.6) * 240;
  return {
    label: new Date(START + index * DAY).toLocaleDateString("en-US", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }),
    value: Math.round(5600 + index * 32 + launch - outage + week + drift),
  };
});

const dollars = (value: number) => `$${value.toLocaleString("en-US")}`;

export const RangeCaliperDemo = () => {
  const [question, setQuestion] = useState("");
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <RangeCaliper
        title="Daily revenue"
        data={DATA}
        defaultValue={[21, 41]}
        format={dollars}
        formatAxis={(value) => (value === 0 ? "$0" : `$${value / 1000}K`)}
        onValueChange={() => setQuestion("")}
        onAsk={({ from, to, change }) =>
          setQuestion(
            `Why did revenue ${change < 0 ? "fall" : "rise"} ${dollars(Math.abs(change))} from ${from.label} to ${to.label}?`
          )
        }
      />
      <p
        role="status"
        className="text-muted-foreground min-h-5 px-3 text-center text-[13px] text-balance"
      >
        {question || "Drag across the chart to measure any stretch"}
      </p>
    </div>
  );
};
