"use client";

import {
  CalendarDaysIcon,
  CompassIcon,
  FolderIcon,
  MessageCircleIcon,
  MusicIcon,
  TerminalIcon,
} from "lucide-react";
import { useState } from "react";

import { MagnifyDock } from "@/registry/motion/magnify-dock";

const tile =
  "border-transparent text-white dark:border-transparent [&_svg]:drop-shadow-[0_1px_1px_rgb(0_0_0/0.2)]";

const items = [
  {
    className: `${tile} bg-linear-to-b from-sky-400 to-blue-600`,
    icon: <CompassIcon />,
    label: "Browser",
    value: "browser",
  },
  {
    className: `${tile} bg-linear-to-b from-emerald-400 to-green-600`,
    icon: <MessageCircleIcon />,
    label: "Messages",
    value: "messages",
  },
  {
    className: `${tile} bg-linear-to-b from-amber-300 to-orange-500`,
    icon: <FolderIcon />,
    label: "Files",
    value: "files",
  },
  {
    className: `${tile} bg-linear-to-b from-rose-400 to-pink-600`,
    icon: <MusicIcon />,
    label: "Music",
    value: "music",
  },
  {
    className: `${tile} bg-linear-to-b from-violet-400 to-indigo-600`,
    icon: <CalendarDaysIcon />,
    label: "Calendar",
    value: "calendar",
  },
  {
    className: `${tile} bg-linear-to-b from-zinc-600 to-zinc-900 dark:from-zinc-700 dark:to-zinc-950`,
    icon: <TerminalIcon />,
    label: "Terminal",
    value: "terminal",
  },
];

export const MagnifyDockDemo = () => {
  const [open, setOpen] = useState("browser");

  return (
    <div className="flex flex-col items-center gap-5 pt-16 pb-4">
      <MagnifyDock
        items={items}
        value={open}
        onValueChange={setOpen}
        aria-label="Apps"
      />
      <p className="text-xs text-muted-foreground">
        Open:{" "}
        <span className="font-medium text-foreground">
          {items.find((item) => item.value === open)?.label}
        </span>
      </p>
    </div>
  );
};
