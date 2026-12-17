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

  return (
    <SortableList
      values={queue}
      onReorder={setQueue}
      className="w-full max-w-[20rem]"
    >
      {queue.map((song) => (
        <SortableListItem
          key={song.id}
          value={song}
          label={song.title}
          className="border-border/60 border dark:border-white/[0.08] dark:bg-card"
        >
          <img
            src={song.cover}
            alt=""
            draggable={false}
            className="size-9 shrink-0 rounded-md object-cover select-none"
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{song.title}</span>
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
  );
};
