"use client";

import {
  ArrowDownWideNarrow,
  Bug,
  CheckCheck,
  CreditCard,
  GitPullRequest,
  Inbox,
  MessageSquare,
  Plus,
  Rocket,
  Shuffle,
  UserPlus,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/ui/button";
import {
  AnimatedList,
  AnimatedListItem,
  useAnimatedList,
} from "@/registry/ui/animated-list";

interface Notification {
  id: number;
  icon: LucideIcon;
  title: string;
  detail: string;
  /** Minutes ago. */
  age: number;
}

const templates: Omit<Notification, "id" | "age">[] = [
  {
    detail: "feat: keyboard shortcuts for the editor",
    icon: GitPullRequest,
    title: "Maya opened a pull request",
  },
  {
    detail: "Production is live at v2.14.0",
    icon: Rocket,
    title: "Deploy finished",
  },
  {
    detail: "“Can we ship this behind a flag?”",
    icon: MessageSquare,
    title: "Jonas replied in #design",
  },
  {
    detail: "TypeError in checkout/summary.tsx",
    icon: Bug,
    title: "New issue in production",
  },
  {
    detail: "Invoice #1042 for $240.00",
    icon: CreditCard,
    title: "Payment received",
  },
  {
    detail: "Priya joined the Acme workspace",
    icon: UserPlus,
    title: "New team member",
  },
];

const seed: Notification[] = [3, 12, 26, 48, 95, 180].map((age, index) => ({
  ...templates[index],
  age,
  id: index + 1,
}));

const formatAge = (age: number) => {
  if (age === 0) {
    return "now";
  }
  return age < 60 ? `${age}m` : `${Math.floor(age / 60)}h`;
};

export const AnimatedListDemo = () => {
  const { items, remove, set, sort } = useAnimatedList(seed);
  const nextId = React.useRef(seed.length + 1);
  const [announcement, setAnnouncement] = React.useState("");

  const addNotification = () => {
    const id = nextId.current;
    nextId.current += 1;
    // New notifications are "now"; everything else gets a minute older.
    set((previous) => [
      { ...templates[id % templates.length], age: 0, id },
      ...previous.map((item) => ({ ...item, age: item.age + 1 })),
    ]);
    setAnnouncement(
      `New notification: ${templates[id % templates.length].title}`
    );
  };

  const shuffle = () => {
    set((previous) => {
      const next = [...previous];
      for (let index = next.length - 1; index > 0; index -= 1) {
        const swap = Math.floor(Math.random() * (index + 1));
        [next[index], next[swap]] = [next[swap], next[index]];
      }
      return next;
    });
    setAnnouncement("Notifications shuffled");
  };

  const sortByTime = () => {
    sort((a, b) => a.age - b.age);
    setAnnouncement("Notifications sorted, newest first");
  };

  return (
    <div className="@container border-border/60 bg-muted/50 flex w-full max-w-md flex-col rounded-[14px] border p-[3px]">
      <div className="flex items-center gap-1.5 py-1.5 pr-1 pl-3">
        <p className="mr-auto flex items-center gap-2 text-sm font-medium">
          Inbox
          <span className="border-border/60 bg-background text-muted-foreground grid h-5 min-w-6 place-items-center rounded-md border px-1.5 text-xs font-normal tabular-nums dark:border-transparent dark:bg-white/[0.07]">
            {items.length}
          </span>
        </p>
        <Button
          size="sm"
          variant="ghost"
          className="text-muted-foreground hover:text-foreground h-7 rounded-md px-2 text-xs"
          onClick={shuffle}
        >
          <Shuffle />
          <span className="sr-only @sm:not-sr-only">Shuffle</span>
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="text-muted-foreground hover:text-foreground h-7 rounded-md px-2 text-xs"
          onClick={sortByTime}
        >
          <ArrowDownWideNarrow />
          <span className="sr-only @sm:not-sr-only">Sort</span>
        </Button>
        <Button
          size="sm"
          className="h-7 rounded-md px-2.5 text-xs"
          onClick={addNotification}
        >
          <Plus />
          Add
        </Button>
      </div>
      <div className="relative">
        <AnimatedList
          aria-label="Notifications"
          className="h-72 overflow-y-auto overscroll-contain [scrollbar-width:thin]"
        >
          {items.map((item) => (
            <AnimatedListItem key={item.id} id={item.id} className="pr-1.5">
              <span className="bg-muted border-background grid size-8 shrink-0 place-items-center rounded-lg border-2 shadow-[0_1px_3px_rgb(0_0_0/0.14)]">
                <item.icon
                  aria-hidden
                  className="text-muted-foreground size-4"
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{item.title}</span>
                <span className="text-muted-foreground block truncate text-xs">
                  {item.detail}
                </span>
              </span>
              <span className="text-muted-foreground shrink-0 font-mono text-[0.7rem] tabular-nums">
                {formatAge(item.age)}
              </span>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={`Dismiss: ${item.title}`}
                className="text-muted-foreground size-7"
                onClick={() => {
                  remove(item.id);
                  setAnnouncement(`Dismissed: ${item.title}`);
                }}
              >
                <X />
              </Button>
            </AnimatedListItem>
          ))}
        </AnimatedList>
        {items.length === 0 ? (
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <div className="flex flex-col items-center gap-2 text-center">
              <span className="border-border/60 bg-background grid size-10 place-items-center rounded-lg border">
                <Inbox aria-hidden className="text-muted-foreground size-5" />
              </span>
              <p className="text-sm font-medium">You&apos;re all caught up</p>
              <p className="text-muted-foreground text-xs">
                New notifications will show up here.
              </p>
            </div>
          </div>
        ) : null}
      </div>
      <div className="flex items-center justify-between gap-3 py-1.5 pr-1 pl-3">
        <p className="text-muted-foreground text-xs">
          {items.length === 0 ? "Nothing new" : `${items.length} unread`}
        </p>
        <Button
          size="sm"
          variant="ghost"
          disabled={items.length === 0}
          className="text-muted-foreground hover:text-foreground h-7 rounded-md px-2 text-xs"
          onClick={() => {
            set([]);
            setAnnouncement("All notifications marked as read");
          }}
        >
          <CheckCheck />
          Mark all as read
        </Button>
      </div>
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );
};
