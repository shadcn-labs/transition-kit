"use client";

import { useState } from "react";

import {
  SortableList,
  SortableListHandle,
  SortableListItem,
} from "@/registry/motion/sortable-list";

const initialQueue = [
  {
    artist: "Low Tide Club",
    cover: "/images/motion/cover-tide.webp",
    id: "tide",
    seconds: 222,
    title: "Slow Water",
  },
  {
    artist: "Marlo Venn",
    cover: "/images/motion/cover-orb.webp",
    id: "orb",
    seconds: 245,
    title: "Afterglow",
  },
  {
    artist: "Paper Lanterns",
    cover: "/images/motion/cover-bloom.webp",
    id: "bloom",
    seconds: 178,
    title: "Violet Hour",
  },
  {
    artist: "Nadia Oro",
    cover: "/images/motion/cover-dusk.webp",
    id: "dusk",
    seconds: 311,
    title: "Night Drive",
  },
];

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export const SortableListDemo = () => {
  const [queue, setQueue] = useState(initialQueue);
  const total = queue.reduce((sum, song) => sum + song.seconds, 0);

  return (
    <div className="border-border/60 bg-muted/50 w-full max-w-[20rem] rounded-[14px] border p-[3px]">
      <div className="flex items-center justify-between px-3 py-2">
        <p className="text-sm font-medium">Up next</p>
        <span className="border-border/60 bg-background text-muted-foreground grid h-5 min-w-6 place-items-center rounded-md border px-1.5 text-xs tabular-nums dark:border-transparent dark:bg-white/[0.07]">
          {queue.length}
        </span>
      </div>
      <SortableList values={queue} onReorder={setQueue} className="gap-[3px]">
        {queue.map((song, index) => (
          <SortableListItem key={song.id} value={song} label={song.title}>
            <img
              src={song.cover}
              alt=""
              draggable={false}
              className="size-9 shrink-0 rounded-md object-cover select-none"
            />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5">
                <span className="truncate font-medium">{song.title}</span>
                {index === 0 && (
                  <span className="inline-flex h-5 shrink-0 items-center rounded-md border border-emerald-500/15 bg-emerald-500/10 px-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                    Next
                  </span>
                )}
              </span>
              <span className="text-muted-foreground block truncate text-xs">
                {song.artist}
              </span>
            </span>
            <span className="text-muted-foreground text-xs tabular-nums">
              {clock(song.seconds)}
            </span>
            <SortableListHandle />
          </SortableListItem>
        ))}
      </SortableList>
      <p className="text-muted-foreground flex justify-between px-3 py-2 text-xs">
        Drag the handle to reorder
        <span>
          Total{" "}
          <span className="text-foreground font-medium tabular-nums">
            {clock(total)}
          </span>
        </span>
      </p>
    </div>
  );
};
