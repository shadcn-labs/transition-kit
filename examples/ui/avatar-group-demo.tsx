"use client";

import * as React from "react";

import { AvatarGroup } from "@/registry/ui/avatar-group";

const team = [
  { name: "Ava Chen", src: "/images/people/ava.webp" },
  { name: "Marcus Reid", src: "/images/people/marcus.webp" },
  { name: "Priya Patel", src: "/images/people/priya.webp" },
  { name: "Diego Alvarez", src: "/images/people/diego.webp" },
  { name: "Mira Okafor", src: "/images/people/mira.webp" },
  { name: "Tom Becker", src: "/images/people/tom.webp" },
];

export const AvatarGroupDemo = () => {
  const [expanded, setExpanded] = React.useState(false);

  return (
    <div className="border-border/60 bg-muted/50 rounded-[14px] border p-[3px] w-full max-w-sm">
      <div className="border-border/60 bg-card text-card-foreground rounded-[10px] border shadow-xs flex flex-col gap-4 p-4">
        <div className="flex items-center gap-2">
          <p className="text-base font-medium">Launch review</p>
          <span className="inline-flex h-5 items-center rounded-md border border-amber-500/15 bg-amber-500/10 px-1.5 text-xs font-medium text-amber-800 dark:text-amber-300">
            In review
          </span>
        </div>
        <AvatarGroup
          aria-label="Reviewers"
          items={team}
          max={4}
          expanded={expanded}
          onExpandedChange={setExpanded}
        />
      </div>
      <p className="text-muted-foreground px-3 py-2 text-xs">
        {expanded
          ? `All ${team.length} reviewers`
          : "Tap the count to see everyone"}
      </p>
    </div>
  );
};
