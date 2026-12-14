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
      <kbd className="bg-muted rounded-md border px-1.5 font-sans text-xs">
        Space
      </kbd>
    </p>
  </div>
);
