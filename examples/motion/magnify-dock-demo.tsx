"use client";

import {
  CompassIcon,
  FolderIcon,
  MailIcon,
  MusicIcon,
  SettingsIcon,
  TerminalIcon,
} from "lucide-react";
import { useState } from "react";

import { MagnifyDock } from "@/registry/motion/magnify-dock";

const items = [
  { icon: <CompassIcon />, label: "Browser", value: "browser" },
  { icon: <TerminalIcon />, label: "Terminal", value: "terminal" },
  { icon: <FolderIcon />, label: "Files", value: "files" },
  { icon: <MailIcon />, label: "Mail", value: "mail" },
  { icon: <MusicIcon />, label: "Music", value: "music" },
  { icon: <SettingsIcon />, label: "Settings", value: "settings" },
];

export const MagnifyDockDemo = () => {
  const [active, setActive] = useState("terminal");

  return (
    <div className="flex flex-col items-center gap-4 pt-8">
      <MagnifyDock
        items={items}
        value={active}
        onValueChange={setActive}
        aria-label="Applications"
      />
      <p className="text-muted-foreground text-xs">
        Active: <span className="text-foreground font-medium">{active}</span>
      </p>
    </div>
  );
};
