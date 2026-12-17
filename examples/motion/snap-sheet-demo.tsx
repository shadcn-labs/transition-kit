"use client";

import {
  BookOpenIcon,
  CoffeeIcon,
  MapPinIcon,
  ShoppingBasketIcon,
  TrainFrontIcon,
  TreesIcon,
  UtensilsIcon,
} from "lucide-react";
import { useState } from "react";

import { SnapSheet } from "@/registry/motion/snap-sheet";

const STATUS = {
  closed: {
    className:
      "border-border/70 bg-muted/40 text-muted-foreground dark:border-transparent dark:bg-white/[0.07]",
    label: "Closed",
  },
  open: {
    className:
      "border-emerald-500/15 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
    label: "Open",
  },
  soon: {
    className:
      "border-amber-500/15 bg-amber-500/10 text-amber-800 dark:text-amber-300",
    label: "Closes soon",
  },
} as const;

const places = [
  {
    distance: "0.3 km",
    icon: CoffeeIcon,
    meta: "Coffee · until 6pm",
    name: "Common Grounds",
    status: "soon",
  },
  {
    distance: "0.7 km",
    icon: TreesIcon,
    meta: "Park · all day",
    name: "Riverside Park",
    status: "open",
  },
  {
    distance: "0.9 km",
    icon: TrainFrontIcon,
    meta: "Station · next train in 3 min",
    name: "Central Station",
    status: "open",
  },
  {
    distance: "1.2 km",
    icon: ShoppingBasketIcon,
    meta: "Market · until 9pm",
    name: "Old Town Market",
    status: "open",
  },
  {
    distance: "1.4 km",
    icon: BookOpenIcon,
    meta: "Library · until 8pm",
    name: "Harbour Library",
    status: "open",
  },
  {
    distance: "1.8 km",
    icon: UtensilsIcon,
    meta: "Restaurant · opens at 5pm",
    name: "Little Kitchen",
    status: "closed",
  },
] as const;

export const SnapSheetDemo = () => {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:ring-ring/50 inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2"
      >
        <MapPinIcon className="size-4" />
        Show nearby
      </button>
      <p className="text-muted-foreground text-xs">
        Drag the sheet between heights, or flick it down
      </p>
      <SnapSheet
        open={open}
        onOpenChange={setOpen}
        title="Nearby"
        description={`${places.length} places within a 20 minute walk`}
      >
        <ul className="divide-border/50 -mx-2 flex flex-col divide-y dark:divide-white/[0.06]">
          {places.map(({ distance, icon: Icon, meta, name, status }) => (
            <li
              key={name}
              className="hover:bg-muted/60 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors dark:hover:bg-white/[0.04]"
            >
              <span className="bg-muted border-background text-foreground grid size-10 shrink-0 place-items-center rounded-[10px] border-2 shadow-[0_1px_3px_rgb(0_0_0/0.14)] dark:border-white/[0.06] dark:shadow-none">
                <Icon className="size-[18px]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-medium">{name}</span>
                  <span
                    className={`inline-flex h-5 shrink-0 items-center rounded-[5px] border px-1.5 text-[11px] font-medium ${STATUS[status].className}`}
                  >
                    {STATUS[status].label}
                  </span>
                </span>
                <span className="text-muted-foreground block truncate text-xs">
                  {meta}
                </span>
              </span>
              <span className="text-muted-foreground text-[11px] tabular-nums">
                {distance}
              </span>
            </li>
          ))}
        </ul>
      </SnapSheet>
    </div>
  );
};
