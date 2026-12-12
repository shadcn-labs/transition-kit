"use client";

import { MessageCircleIcon, RepeatIcon } from "lucide-react";

import { HeartButton } from "@/registry/ui/heart-button";

const replies = [
  { author: "Noor", likes: 12, text: "The drain on unlike is so satisfying." },
  { author: "Theo", likes: 9, text: "Shipping this in our changelog today." },
];

export const HeartButtonDemo = () => (
  <div className="border-border/60 bg-muted/50 rounded-[14px] border p-[3px] w-full max-w-sm">
    <div className="border-border/60 bg-card text-card-foreground rounded-[10px] border shadow-xs overflow-hidden">
      <div className="space-y-3 p-4">
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="size-9 shrink-0 rounded-full bg-[conic-gradient(at_30%_30%,var(--color-chart-1),var(--color-chart-2),var(--color-chart-3),var(--color-chart-1))]"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">Mira Okafor</p>
            <p className="text-muted-foreground text-xs">2h · Design notes</p>
          </div>
        </div>
        <p className="text-sm leading-relaxed">
          Small rewards make a product feel alive. A like should feel like a
          little pop, not a checkbox.
        </p>
        <div className="-mx-2 flex items-center gap-1">
          <HeartButton defaultCount={999} />
          <span className="text-muted-foreground inline-flex h-8 items-center gap-1.5 px-2.5 text-sm tabular-nums">
            <MessageCircleIcon aria-hidden className="size-4" />
            {replies.length}
          </span>
          <span className="text-muted-foreground inline-flex h-8 items-center gap-1.5 px-2.5 text-sm tabular-nums">
            <RepeatIcon aria-hidden className="size-4" />
            18
          </span>
        </div>
      </div>
      <ul className="divide-border/60 border-border/60 divide-y border-t">
        {replies.map((reply) => (
          <li
            key={reply.author}
            className="flex items-center gap-2 py-2 pr-2 pl-4"
          >
            <p className="min-w-0 flex-1 truncate text-sm">
              <span className="font-medium">{reply.author}</span>{" "}
              <span className="text-muted-foreground">{reply.text}</span>
            </p>
            <HeartButton
              defaultCount={reply.likes}
              label={`Like ${reply.author}'s reply`}
              className="h-7 px-2 text-xs"
            />
          </li>
        ))}
      </ul>
    </div>
  </div>
);
