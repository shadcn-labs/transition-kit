"use client";

import {
  BellIcon,
  HouseIcon,
  SearchIcon,
  SettingsIcon,
  UserIcon,
} from "lucide-react";
import { useState } from "react";

import { ExpandableTabs } from "@/registry/motion/expandable-tabs";

const tabs = [
  { icon: <HouseIcon />, label: "Home", value: "home" },
  { icon: <SearchIcon />, label: "Search", value: "search" },
  { icon: <BellIcon />, label: "Activity", value: "activity" },
  { icon: <UserIcon />, label: "Profile", value: "profile" },
  { icon: <SettingsIcon />, label: "Settings", value: "settings" },
];

const captions: Record<string, string> = {
  activity: "3 new mentions since yesterday",
  home: "Your feed, sorted by what's new",
  profile: "Edit your name, photo and links",
  search: "Find people, posts and tags",
  settings: "Notifications, privacy and theme",
};

export const ExpandableTabsDemo = () => {
  const [tab, setTab] = useState("home");

  return (
    <div className="flex flex-col items-center gap-4">
      <ExpandableTabs
        tabs={tabs}
        value={tab}
        onValueChange={setTab}
        aria-label="Sections"
      />
      <p className="text-muted-foreground text-xs">{captions[tab]}</p>
    </div>
  );
};
