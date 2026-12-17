"use client";

import { CheckIcon, Trash2Icon } from "lucide-react";

import { HoldButton } from "@/registry/motion/hold-button";

export const HoldButtonDemo = () => (
  <div className="flex flex-col items-center gap-3">
    <HoldButton
      variant="destructive"
      completedChildren={
        <>
          <CheckIcon />
          Deleted
        </>
      }
    >
      <Trash2Icon />
      Hold to delete
    </HoldButton>
    <p className="text-muted-foreground text-xs">
      Press and hold, or hold{" "}
      <kbd className="border-border/70 bg-background inline-flex h-5 items-center rounded-[5px] border px-1.5 font-sans text-[11px] shadow-[0_1px_0_rgb(0_0_0/0.06)] dark:border-white/[0.08] dark:bg-white/[0.06] dark:shadow-none">
        Space
      </kbd>
    </p>
  </div>
);
