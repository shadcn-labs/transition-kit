"use client";

import { TokenTiles } from "@/registry/motion/token-tiles";

const SERIES = [
  { color: "#0077ff", id: "code", label: "Coding" },
  { color: "#12a594", id: "research", label: "Research" },
  { color: "#8e4ec6", id: "support", label: "Support" },
];

const USAGE = [
  [310, 150, 90],
  [420, 210, 110],
  [380, 260, 120],
  [530, 240, 140],
  [460, 180, 130],
  [120, 60, 100],
  [90, 40, 90],
  [480, 310, 120],
  [640, 330, 150],
  [710, 420, 160],
  [590, 380, 170],
  [520, 250, 140],
  [160, 90, 110],
  [340, 220, 100],
];

const DATA = USAGE.map(([code, research, support], index) => {
  const date = new Date(Date.UTC(2026, 11, 14 + index));
  return {
    label: String(date.getUTCDate()),
    title: date.toLocaleDateString("en-US", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
      weekday: "long",
    }),
    values: {
      code: code * 1000,
      research: research * 1000,
      support: support * 1000,
    },
  };
});

export const TokenTilesDemo = () => (
  <TokenTiles
    className="max-w-lg"
    title="Agent usage, last 14 days"
    data={DATA}
    series={SERIES}
    budget={1_000_000}
  />
);
