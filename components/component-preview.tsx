"use client";

import { RotateCcwIcon } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export const ComponentPreview = ({
  bare = false,
  className,
  children,
}: {
  /**
   * Render children directly, without the framed preview container. Use it
   * when the demo already draws its own window, like the page demos.
   */
  bare?: boolean;
  /** Unused, kept so existing pages keep working; the code lives under Installation. */
  name?: string;
  src?: string;
  title?: string;
  className?: string;
  children: ReactNode;
}) => {
  const [run, setRun] = useState(0);

  if (bare) {
    return <div className="mt-6">{children}</div>;
  }
  return (
    <div data-slot="component-preview" className="bezel mt-6 w-full">
      <div
        key={run}
        className={cn(
          "bezel-inner @container relative flex min-h-96 w-full items-center justify-center p-4 shadow-none sm:p-10",
          className
        )}
      >
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground hover:text-foreground absolute top-2 right-2 z-10 size-7 rounded-md"
              aria-label="Replay preview"
              onClick={() => setRun((count) => count + 1)}
            >
              <RotateCcwIcon className="size-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Replay</TooltipContent>
        </Tooltip>
        {children}
      </div>
    </div>
  );
};
