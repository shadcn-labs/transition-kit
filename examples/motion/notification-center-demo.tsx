"use client";

import {
  AtSignIcon,
  GitPullRequestIcon,
  KeyRoundIcon,
  MessageSquareIcon,
  PlusIcon,
  ReceiptIcon,
  RocketIcon,
  SendIcon,
  UserPlusIcon,
} from "lucide-react";
import { useState } from "react";

import { NotificationCenter } from "@/registry/motion/notification-center";
import type { NotificationItem } from "@/registry/motion/notification-center";

const Avatar = ({
  src,
  icon,
  tone,
}: {
  src: string;
  icon: React.ReactNode;
  tone: string;
}) => (
  <span className="relative block">
    <img
      src={src}
      alt=""
      draggable={false}
      className="size-8 rounded-full object-cover select-none"
    />
    <span
      className={`ring-card dark:ring-background absolute -right-1 -bottom-1 grid size-4 place-items-center rounded-full ring-2 [&_svg]:size-2.5 ${tone}`}
    >
      {icon}
    </span>
  </span>
);

const Tile = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className: string;
}) => (
  <span
    className={`border-background grid size-8 place-items-center rounded-[10px] border-2 shadow-[0_1px_3px_rgb(0_0_0/0.14)] dark:border-white/[0.06] dark:shadow-none [&_svg]:size-3.5 ${className}`}
  >
    {children}
  </span>
);

const Actor = ({ children }: { children: React.ReactNode }) => (
  <span className="text-foreground font-medium">{children}</span>
);

const ACTION =
  "focus-visible:ring-ring/50 inline-flex h-7 min-w-18 items-center justify-center rounded-md px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-[3px]";

const initial: NotificationItem[] = [
  {
    description: "Marketing",
    group: "Today",
    id: "mention",
    media: (
      <Avatar
        src="/images/people/priya.webp"
        icon={<AtSignIcon />}
        tone="bg-sky-500 text-white"
      />
    ),
    preview: "“Can you check the pricing table before Friday?”",
    time: "2m ago",
    title: (
      <>
        <Actor>Priya Shah</Actor> mentioned you in <Actor>Q4 launch plan</Actor>
      </>
    ),
  },
  {
    description: "web-app",
    group: "Today",
    id: "deploy",
    media: (
      <Tile className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
        <RocketIcon />
      </Tile>
    ),
    time: "18m ago",
    title: (
      <>
        <Actor>Deploy #482</Actor> is live on production
      </>
    ),
  },
  {
    description: "Finance",
    group: "Today",
    id: "access",
    media: (
      <Avatar
        src="/images/people/marcus.webp"
        icon={<KeyRoundIcon />}
        tone="bg-amber-500 text-white"
      />
    ),
    time: "1h ago",
    title: (
      <>
        <Actor>Marcus Lee</Actor> requested access to <Actor>Billing</Actor>
      </>
    ),
  },
  {
    description: "Northwind Traders",
    group: "Earlier",
    id: "invoice",
    media: (
      <Tile className="bg-sky-500/10 text-sky-600 dark:text-sky-400">
        <ReceiptIcon />
      </Tile>
    ),
    read: true,
    time: "Yesterday",
    title: (
      <>
        <Actor>Invoice #1042</Actor> was paid <Actor>$2,400.00</Actor>
      </>
    ),
  },
  {
    description: "Lumen Studio",
    group: "Earlier",
    id: "joined",
    media: (
      <Avatar
        src="/images/people/ava.webp"
        icon={<UserPlusIcon />}
        tone="bg-violet-500 text-white"
      />
    ),
    read: true,
    time: "Monday",
    title: (
      <>
        <Actor>Ava Brooks</Actor> joined <Actor>Design</Actor>
      </>
    ),
  },
];

const incoming: Omit<NotificationItem, "id" | "time">[] = [
  {
    description: "web-app",
    media: (
      <Avatar
        src="/images/people/diego.webp"
        icon={<GitPullRequestIcon />}
        tone="bg-emerald-500 text-white"
      />
    ),
    preview: "“Looks good, merging after lunch.”",
    title: (
      <>
        <Actor>Diego Ruiz</Actor> approved <Actor>#318 Faster search</Actor>
      </>
    ),
  },
  {
    description: "3 new signups",
    media: (
      <Tile className="bg-violet-500/10 text-violet-600 dark:text-violet-400">
        <SendIcon />
      </Tile>
    ),
    title: (
      <>
        <Actor>Launch email</Actor> is converting
      </>
    ),
  },
  {
    description: "Weekly sync",
    media: (
      <Avatar
        src="/images/people/mira.webp"
        icon={<MessageSquareIcon />}
        tone="bg-sky-500 text-white"
      />
    ),
    preview: "“Can we move it to 3pm?”",
    title: (
      <>
        <Actor>Mira Kovac</Actor> replied to your comment
      </>
    ),
  },
];

export const NotificationCenterDemo = ({
  alwaysOpen = false,
}: {
  alwaysOpen?: boolean;
}) => {
  const [notifications, setNotifications] = useState(initial);
  const [sent, setSent] = useState(0);

  const send = () => {
    const next = incoming[sent % incoming.length];
    setNotifications((current) => [
      { ...next, group: "Today", id: `new-${sent}`, time: "Just now" },
      ...current,
    ]);
    setSent((count) => count + 1);
  };

  const resolve = (id: string, outcome: string) =>
    setNotifications((current) =>
      current.map((item) =>
        item.id === id ? { ...item, description: outcome, read: true } : item
      )
    );

  const items = notifications.map((item) =>
    item.id === "access" && !item.read
      ? {
          ...item,
          actions: (
            <>
              <button
                type="button"
                onClick={() => resolve("access", "Access granted")}
                className={`${ACTION} bg-foreground text-background hover:bg-foreground/90`}
              >
                Approve
              </button>
              <button
                type="button"
                onClick={() => resolve("access", "Request declined")}
                className={`${ACTION} bg-muted text-foreground hover:bg-muted/70 dark:bg-white/[0.08] dark:hover:bg-white/[0.12]`}
              >
                Decline
              </button>
            </>
          ),
        }
      : item
  );

  return (
    <div className="@container flex min-h-[29rem] w-full max-w-[22rem] items-start justify-end">
      <NotificationCenter
        defaultOpen
        open={alwaysOpen || undefined}
        notifications={items}
        onNotificationsChange={(next) =>
          setNotifications(
            next.map((item) => ({ ...item, actions: undefined }))
          )
        }
        panelClassName="w-[min(22rem,100cqw)]"
        footer={
          <>
            <button
              type="button"
              className="hover:text-foreground focus-visible:ring-ring/50 rounded-md transition-colors outline-none focus-visible:ring-[3px]"
            >
              View all activity
            </button>
            <button
              type="button"
              onClick={send}
              className="hover:text-foreground focus-visible:ring-ring/50 inline-flex items-center gap-1 rounded-md transition-colors outline-none focus-visible:ring-[3px]"
            >
              <PlusIcon aria-hidden="true" className="size-3" />
              Simulate
            </button>
          </>
        }
      />
    </div>
  );
};
