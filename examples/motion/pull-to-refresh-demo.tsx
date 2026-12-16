"use client";

import { useState } from "react";

import { PullToRefresh } from "@/registry/motion/pull-to-refresh";

const authors = [
  { avatar: "/images/people/mira.webp", name: "Mira" },
  { avatar: "/images/people/marcus.webp", name: "Marcus" },
  { avatar: "/images/people/priya.webp", name: "Priya" },
  { avatar: "/images/people/diego.webp", name: "Diego" },
  { avatar: "/images/people/ava.webp", name: "Ava" },
  { avatar: "/images/people/tom.webp", name: "Tom" },
];
const notes = [
  "shipped a fix for the flaky upload test",
  "commented on the pricing page",
  "merged the dark mode tweaks",
  "started a thread about onboarding",
  "uploaded new product photos",
  "closed 3 issues",
];

const INITIAL = 8;

const makePost = (seed: number) => ({
  author: authors[seed % authors.length],
  id: seed,
  note: notes[seed % notes.length],
  time: seed >= INITIAL ? "now" : `${(INITIAL - seed) * 7}m`,
});

const wait = (ms: number) =>
  // oxlint-disable-next-line promise/avoid-new -- setTimeout has no promise form in the browser
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

export const PullToRefreshDemo = () => {
  const [posts, setPosts] = useState(() =>
    Array.from({ length: INITIAL }, (_, index) => makePost(index))
  );
  const [refreshes, setRefreshes] = useState(0);

  return (
    <div className="border-border/60 bg-muted/50 w-full max-w-xs rounded-[14px] border p-[3px]">
      <div className="flex items-center justify-between px-3 py-2">
        <p className="text-sm font-medium">Activity</p>
        <span className="border-border/60 bg-background text-muted-foreground grid h-5 min-w-6 place-items-center rounded-md border px-1.5 text-xs tabular-nums dark:border-transparent dark:bg-white/[0.07]">
          {posts.length}
        </span>
      </div>
      <div className="bg-card overflow-hidden rounded-[10px] shadow-[0_1px_2px_rgb(0_0_0/0.06)] dark:bg-background dark:shadow-none">
        <PullToRefresh
          className="h-64 [scrollbar-width:none]"
          onRefresh={async () => {
            await wait(1200);
            setPosts((current) => [makePost(current.length), ...current]);
            setRefreshes((count) => count + 1);
          }}
        >
          <ul className="divide-border/40 divide-y">
            {posts.map((post) => (
              <li key={post.id} className="flex items-start gap-3 px-3 py-2.5">
                <img
                  src={post.author.avatar}
                  alt=""
                  draggable={false}
                  className="bg-muted size-7 shrink-0 rounded-full object-cover select-none"
                />
                <p className="min-w-0 flex-1 text-sm leading-snug">
                  <span className="font-medium">{post.author.name}</span>{" "}
                  <span className="text-muted-foreground">{post.note}</span>
                </p>
                {post.time === "now" ? (
                  <span className="inline-flex h-5 shrink-0 items-center rounded-md border border-emerald-500/15 bg-emerald-500/10 px-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                    New
                  </span>
                ) : (
                  <span className="text-muted-foreground pt-0.5 text-xs tabular-nums">
                    {post.time}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </PullToRefresh>
      </div>
      <p className="text-muted-foreground flex justify-between px-3 py-2 text-xs">
        Pull down to refresh
        <span>
          {refreshes === 0 ? (
            "Updated 8m ago"
          ) : (
            <>
              <span className="text-foreground font-medium tabular-nums">
                {refreshes}
              </span>{" "}
              new
            </>
          )}
        </span>
      </p>
    </div>
  );
};
