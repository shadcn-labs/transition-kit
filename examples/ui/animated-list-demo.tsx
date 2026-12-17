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
  media: React.ReactNode;
  title: React.ReactNode;
  label: string;
  quote?: string;
  source: string;
  /** Minutes ago. */
  age: number;
}

const Strong = ({ children }: { children: React.ReactNode }) => (
  <span className="text-foreground font-medium">{children}</span>
);

const Avatar = ({
  src,
  icon: Icon,
  tone,
}: {
  src: string;
  icon: LucideIcon;
  tone: string;
}) => (
  <span className="relative block size-8">
    <img
      src={src}
      alt=""
      draggable={false}
      className="size-8 rounded-full object-cover"
    />
    <span
      className={`ring-card dark:ring-background absolute -right-1 -bottom-1 grid size-4 place-items-center rounded-full text-white ring-2 ${tone}`}
    >
      <Icon aria-hidden className="size-2.5" />
    </span>
  </span>
);

const Tile = ({ icon: Icon, tone }: { icon: LucideIcon; tone: string }) => (
  <span
    className={`border-background grid size-8 place-items-center rounded-[10px] border-2 shadow-[0_1px_3px_rgb(0_0_0/0.14)] dark:border-white/[0.06] dark:shadow-none ${tone}`}
  >
    <Icon aria-hidden className="size-3.5" />
  </span>
);

const templates: Omit<Notification, "id" | "age">[] = [
  {
    label: "Priya Shah opened a pull request",
    media: (
      <Avatar
        src="/images/people/priya.webp"
        icon={GitPullRequest}
        tone="bg-emerald-500"
      />
    ),
    source: "web-app",
    title: (
      <>
        <Strong>Priya Shah</Strong> opened{" "}
        <Strong>#318 Keyboard shortcuts</Strong>
      </>
    ),
  },
  {
    label: "Deploy 482 is live",
    media: (
      <Tile
        icon={Rocket}
        tone="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
      />
    ),
    source: "v2.14.0",
    title: (
      <>
        <Strong>Deploy #482</Strong> is live on <Strong>production</Strong>
      </>
    ),
  },
  {
    label: "Marcus Lee replied in design",
    media: (
      <Avatar
        src="/images/people/marcus.webp"
        icon={MessageSquare}
        tone="bg-sky-500"
      />
    ),
    quote: "“Can we ship this behind a flag?”",
    source: "Design",
    title: (
      <>
        <Strong>Marcus Lee</Strong> replied in <Strong>#design</Strong>
      </>
    ),
  },
  {
    label: "New issue in checkout",
    media: (
      <Tile icon={Bug} tone="bg-rose-500/10 text-rose-600 dark:text-rose-400" />
    ),
    source: "summary.tsx",
    title: (
      <>
        <Strong>TypeError</Strong> in <Strong>checkout</Strong>
      </>
    ),
  },
  {
    label: "Northwind paid 240 dollars",
    media: (
      <Tile
        icon={CreditCard}
        tone="bg-sky-500/10 text-sky-600 dark:text-sky-400"
      />
    ),
    source: "Invoice #1042",
    title: (
      <>
        <Strong>Northwind</Strong> paid <Strong>$240.00</Strong>
      </>
    ),
  },
  {
    label: "Ava Brooks joined Design",
    media: (
      <Avatar
        src="/images/people/ava.webp"
        icon={UserPlus}
        tone="bg-violet-500"
      />
    ),
    source: "Lumen Studio",
    title: (
      <>
        <Strong>Ava Brooks</Strong> joined <Strong>Design</Strong>
      </>
    ),
  },
];

const seed: Notification[] = [3, 12, 26, 48, 95, 180].map((age, index) => ({
  ...templates[index],
  age,
  id: index + 1,
}));

const formatAge = (age: number) => {
  if (age === 0) {
    return "Just now";
  }
  return age < 60 ? `${age}m ago` : `${Math.floor(age / 60)}h ago`;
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
      `New notification: ${templates[id % templates.length].label}`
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
    <div className="@container border-border/60 bg-muted/50 flex w-full max-w-md flex-col rounded-[14px] border p-[3px] dark:border-white/[0.06] dark:bg-card">
      <div className="flex items-center gap-1 py-1.5 pr-1 pl-2.5">
        <p className="mr-auto text-sm font-medium">Inbox</p>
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
          className="bg-card h-72 gap-0 overflow-y-auto overscroll-contain rounded-[11px] px-3 shadow-[0_1px_2px_rgb(0_0_0/0.06)] [scrollbar-width:none] dark:bg-background dark:shadow-none [&::-webkit-scrollbar]:hidden"
        >
          {items.map((item) => (
            <AnimatedListItem
              key={item.id}
              id={item.id}
              className="group/row border-border/60 items-start rounded-none bg-transparent px-0 py-3 shadow-none dark:border-white/[0.06] dark:bg-transparent [li+&]:border-t"
            >
              <span className="shrink-0">{item.media}</span>
              <span className="min-w-0 flex-1">
                <span className="text-muted-foreground block text-[13px] leading-5">
                  {item.title}
                </span>
                {item.quote && (
                  <span className="text-foreground/90 block truncate text-[13px] leading-5">
                    {item.quote}
                  </span>
                )}
                <span className="text-muted-foreground/80 mt-0.5 flex min-w-0 items-center gap-1.5 text-xs leading-5">
                  <span className="shrink-0 tabular-nums">
                    {formatAge(item.age)}
                  </span>
                  <span aria-hidden>•</span>
                  <span className="truncate">{item.source}</span>
                </span>
              </span>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={`Dismiss: ${item.label}`}
                className="text-muted-foreground -mr-1 size-6 opacity-0 transition-opacity group-hover/row:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
                onClick={() => {
                  remove(item.id);
                  setAnnouncement(`Dismissed: ${item.label}`);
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
              <span className="border-background bg-muted grid size-9 place-items-center rounded-[10px] border-2 shadow-[0_1px_3px_rgb(0_0_0/0.14)] dark:border-white/[0.06] dark:shadow-none">
                <Inbox aria-hidden className="text-muted-foreground size-4" />
              </span>
              <p className="text-sm font-medium">You&apos;re all caught up</p>
              <p className="text-muted-foreground text-xs">
                New notifications will show up here.
              </p>
            </div>
          </div>
        ) : null}
      </div>
      <div className="flex items-center justify-between gap-3 py-1 pr-1 pl-2.5">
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
