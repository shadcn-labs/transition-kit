"use client";

import { useState } from "react";

import { PullToRefresh } from "@/registry/motion/pull-to-refresh";

const authors = ["Mira", "Theo", "Noor", "Jun", "Ada", "Sol", "Iris", "Kai"];
const notes = [
  "shipped a fix for the flaky upload test",
  "commented on the pricing page",
  "merged the dark mode tweaks",
  "started a thread about onboarding",
  "uploaded new product photos",
  "closed 3 issues",
];

const AVATAR_HUES = [
  "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  "bg-sky-500/15 text-sky-700 dark:text-sky-400",
  "bg-violet-500/15 text-violet-700 dark:text-violet-400",
  "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  "bg-rose-500/15 text-rose-700 dark:text-rose-400",
];

const INITIAL = 8;

const makePost = (seed: number) => ({
  author: authors[seed % authors.length],
  hue: AVATAR_HUES[seed % AVATAR_HUES.length],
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
      <div className="border-border/60 bg-card overflow-hidden rounded-[10px] border shadow-xs">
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
                <span
                  className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-medium ${post.hue}`}
                >
                  {post.author[0]}
                </span>
                <p className="min-w-0 flex-1 text-sm leading-snug">
                  <span className="font-medium">{post.author}</span>{" "}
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
