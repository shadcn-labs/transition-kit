"use client";

import { HeartIcon, RotateCcwIcon, XIcon } from "lucide-react";
import { useState } from "react";

import { SwipeDeck } from "@/registry/motion/swipe-deck";

const stays = [
  {
    id: "cape",
    image: "/images/motion/coast-aerial.webp",
    meta: "4 nights · from $380",
    name: "Cliffside villa",
    place: "Cape Town",
  },
  {
    id: "huts",
    image: "/images/motion/coast-huts.webp",
    meta: "2 nights · from $140",
    name: "Beach hut row",
    place: "South coast",
  },
  {
    id: "harbour",
    image: "/images/motion/coast-harbour.webp",
    meta: "3 nights · from $260",
    name: "Lighthouse loft",
    place: "Old harbour",
  },
  {
    id: "white",
    image: "/images/motion/coast-white.webp",
    meta: "5 nights · from $510",
    name: "Whitewashed suite",
    place: "Bay terraces",
  },
  {
    id: "sunset",
    image: "/images/motion/coast-sunset.webp",
    meta: "3 nights · from $220",
    name: "Quay house",
    place: "Fishing town",
  },
];

const actionClass =
  "border-border/60 bg-card text-muted-foreground hover:text-foreground hover:bg-muted/60 focus-visible:ring-ring/50 flex size-10 items-center justify-center rounded-full border transition-[color,background-color,transform] outline-none active:scale-95 focus-visible:ring-2 disabled:opacity-40";

export const SwipeDeckDemo = () => {
  const [round, setRound] = useState(0);

  return (
    <SwipeDeck
      key={round}
      className="w-56"
      items={stays}
      getKey={(stay) => stay.id}
      renderItem={(stay) => (
        <div className="relative size-full overflow-hidden rounded-[22px] bg-neutral-200 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_16px_32px_-16px_rgb(0_0_0/0.35)]">
          <img
            src={stay.image}
            alt=""
            draggable={false}
            className="absolute inset-0 size-full object-cover select-none"
          />
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-4 text-white">
            <p className="text-[11px] font-medium text-white/70">
              {stay.place}
            </p>
            <p className="mt-0.5 text-base font-semibold tracking-tight">
              {stay.name}
            </p>
            <p className="mt-1 text-xs text-white/80 tabular-nums">
              {stay.meta}
            </p>
          </div>
        </div>
      )}
      empty={
        <button
          type="button"
          onClick={() => setRound((value) => value + 1)}
          className="border-border bg-background hover:bg-muted focus-visible:ring-ring/50 inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2"
        >
          <RotateCcwIcon className="size-3.5" />
          Start over
        </button>
      }
      renderActions={(swipe, current) => (
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Skip"
            disabled={!current}
            onClick={() => swipe("left")}
            className={actionClass}
          >
            <XIcon className="size-4" />
          </button>
          <span className="text-muted-foreground w-12 text-center text-xs tabular-nums">
            {current ? (
              <>
                <span className="text-foreground font-medium">
                  {stays.indexOf(current) + 1}
                </span>{" "}
                / {stays.length}
              </>
            ) : (
              "Done"
            )}
          </span>
          <button
            type="button"
            aria-label="Save"
            disabled={!current}
            onClick={() => swipe("right")}
            className={actionClass}
          >
            <HeartIcon className="size-4" />
          </button>
        </div>
      )}
    />
  );
};
