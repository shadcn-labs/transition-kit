"use client";

import {
  ArchiveIcon,
  BellOffIcon,
  InboxIcon,
  RotateCcwIcon,
  Trash2Icon,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

import { SwipeActions } from "@/registry/motion/swipe-actions";

const initialMessages = [
  {
    from: "Ana Ruiz",
    id: "ana",
    preview: "The launch post is ready for a read",
    time: "2m",
    unread: true,
  },
  {
    from: "Build bot",
    id: "build",
    preview: "Deploy #482 finished in 1m 12s",
    time: "14m",
    unread: true,
  },
  {
    from: "Kenji Sato",
    id: "kenji",
    preview: "Can we move standup to 10:30?",
    time: "1h",
    unread: false,
  },
  {
    from: "Lena Ford",
    id: "lena",
    preview: "Invoice for November attached",
    time: "3h",
    unread: false,
  },
];

const AVATAR_HUES = [
  "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  "bg-sky-500/15 text-sky-700 dark:text-sky-400",
  "bg-violet-500/15 text-violet-700 dark:text-violet-400",
  "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  "bg-rose-500/15 text-rose-700 dark:text-rose-400",
];

const avatarHue = (name: string) =>
  AVATAR_HUES[
    [...name].reduce((sum, char) => sum + (char.codePointAt(0) ?? 0), 0) %
      AVATAR_HUES.length
  ];

const initials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .join("");

export const SwipeActionsDemo = () => {
  const [messages, setMessages] = useState(initialMessages);
  const [muted, setMuted] = useState<ReadonlySet<string>>(new Set());
  const unread = messages.filter((message) => message.unread).length;
  const remove = (id: string) =>
    setMessages((current) => current.filter((message) => message.id !== id));
  const toggleMute = (id: string) =>
    setMuted((current) => {
      const next = new Set(current);
      if (!next.delete(id)) {
        next.add(id);
      }
      return next;
    });

  return (
    <div className="border-border/60 bg-muted/50 w-full max-w-xs rounded-[14px] border p-[3px]">
      <div className="flex items-center justify-between px-3 py-2">
        <p className="text-sm font-medium">Inbox</p>
        <span className="text-muted-foreground text-xs">
          <span className="text-foreground font-medium tabular-nums">
            {unread}
          </span>{" "}
          unread
        </span>
      </div>
      <div className="border-border/60 bg-card overflow-hidden rounded-[10px] border shadow-xs">
        <ul>
          <AnimatePresence initial={false}>
            {messages.map((message) => (
              <motion.li
                key={message.id}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.32, 0.72, 0, 1] }}
                className="border-border/40 overflow-hidden border-b last:border-b-0"
              >
                <SwipeActions
                  actions={[
                    {
                      icon: <BellOffIcon />,
                      label: muted.has(message.id) ? "Unmute" : "Mute",
                      onSelect: () => toggleMute(message.id),
                      variant: "secondary",
                    },
                    {
                      icon: <ArchiveIcon />,
                      label: "Archive",
                      onSelect: () => remove(message.id),
                    },
                    {
                      icon: <Trash2Icon />,
                      label: "Delete",
                      onSelect: () => remove(message.id),
                      variant: "destructive",
                    },
                  ]}
                  actionWidth={64}
                >
                  <div className="flex items-center gap-3 px-3 py-3">
                    <span
                      className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-medium ${avatarHue(message.from)}`}
                    >
                      {initials(message.from)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 text-sm">
                        <span
                          className={
                            message.unread ? "font-medium" : "font-normal"
                          }
                        >
                          {message.from}
                        </span>
                        {muted.has(message.id) && (
                          <BellOffIcon
                            aria-label="Muted"
                            className="text-muted-foreground size-3"
                          />
                        )}
                        <span className="text-muted-foreground ml-auto text-xs tabular-nums">
                          {message.time}
                        </span>
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="text-muted-foreground block min-w-0 flex-1 truncate text-xs">
                          {message.preview}
                        </span>
                        {message.unread && (
                          <span
                            aria-label="Unread"
                            className="bg-foreground size-1.5 shrink-0 rounded-full"
                          />
                        )}
                      </span>
                    </span>
                  </div>
                </SwipeActions>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        {messages.length === 0 && (
          <div className="flex flex-col items-center gap-3 px-6 py-8 text-center">
            <span className="border-border/60 text-muted-foreground grid size-10 place-items-center rounded-lg border">
              <InboxIcon className="size-5" />
            </span>
            <span>
              <span className="block text-sm font-medium">Inbox zero</span>
              <span className="text-muted-foreground block text-xs">
                Every message is archived or deleted.
              </span>
            </span>
            <button
              type="button"
              onClick={() => {
                setMessages(initialMessages);
                setMuted(new Set());
              }}
              className="border-border bg-background hover:bg-muted focus-visible:ring-ring/50 inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2"
            >
              <RotateCcwIcon className="size-3.5" />
              Restore
            </button>
          </div>
        )}
      </div>
      <p className="text-muted-foreground px-3 py-2 text-xs">
        Swipe a message left, or all the way to delete it
      </p>
    </div>
  );
};
