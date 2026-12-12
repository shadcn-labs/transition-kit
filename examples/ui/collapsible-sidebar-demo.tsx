"use client";

import {
  ChartBarIcon,
  HouseIcon,
  InboxIcon,
  SettingsIcon,
  UsersIcon,
} from "lucide-react";

import {
  CollapsibleSidebar,
  CollapsibleSidebarInset,
  CollapsibleSidebarItem,
  CollapsibleSidebarProvider,
  CollapsibleSidebarTrigger,
  useCollapsibleSidebar,
} from "@/registry/ui/collapsible-sidebar";

const links = [
  { icon: <HouseIcon />, label: "Home", value: "home" },
  { icon: <InboxIcon />, label: "Inbox", value: "inbox" },
  { icon: <ChartBarIcon />, label: "Analytics", value: "analytics" },
  { icon: <UsersIcon />, label: "Team", value: "team" },
  { icon: <SettingsIcon />, label: "Settings", value: "settings" },
];

const stats: Record<string, { label: string; value: string; trend: string }[]> =
  {
    analytics: [
      { label: "Visitors", trend: "+12%", value: "24.1k" },
      { label: "Conversion", trend: "+0.4%", value: "3.2%" },
    ],
    home: [
      { label: "Open tasks", trend: "+3", value: "18" },
      { label: "Due today", trend: "+1", value: "4" },
    ],
    inbox: [
      { label: "Unread", trend: "+6", value: "12" },
      { label: "Flagged", trend: "+2", value: "2" },
    ],
    settings: [
      { label: "Integrations", trend: "+1", value: "7" },
      { label: "API keys", trend: "+0", value: "3" },
    ],
    team: [
      { label: "Members", trend: "+2", value: "14" },
      { label: "Pending invites", trend: "+1", value: "3" },
    ],
  };

const Content = () => {
  const { value } = useCollapsibleSidebar();
  const link = links.find((item) => item.value === value);

  return (
    <CollapsibleSidebarInset className="bg-muted/30 flex flex-col overflow-hidden dark:bg-background">
      <div className="border-border/60 bg-background flex h-12 shrink-0 items-center border-b px-4 dark:bg-card">
        <p className="text-[15px] font-medium">{link?.label}</p>
      </div>
      <div className="grid grid-cols-2 gap-2 p-3">
        {(stats[value] ?? []).map((stat) => (
          <div
            key={stat.label}
            className="border-border/60 bg-muted/50 rounded-[14px] border p-[3px]"
          >
            <div className="border-border/60 bg-card rounded-[10px] border p-3 shadow-xs">
              <p className="text-muted-foreground truncate text-xs font-medium">
                {stat.label}
              </p>
              <p className="mt-1 flex items-center gap-2 text-xl font-medium tabular-nums">
                {stat.value}
                <span className="inline-flex h-5 items-center rounded-md border border-emerald-500/15 bg-emerald-500/10 px-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                  {stat.trend}
                </span>
              </p>
            </div>
          </div>
        ))}
      </div>
    </CollapsibleSidebarInset>
  );
};

export const CollapsibleSidebarDemo = () => (
  <CollapsibleSidebarProvider
    defaultValue="home"
    className="border-border/60 bg-background h-72 w-full max-w-xl gap-0 overflow-hidden rounded-xl border"
  >
    <CollapsibleSidebar
      aria-label="Main"
      className="border-border/60 rounded-none border-r"
    >
      <CollapsibleSidebarTrigger className="mb-1" />
      {links.map((link) => (
        <CollapsibleSidebarItem
          key={link.value}
          value={link.value}
          icon={link.icon}
        >
          {link.label}
        </CollapsibleSidebarItem>
      ))}
    </CollapsibleSidebar>
    <Content />
  </CollapsibleSidebarProvider>
);
