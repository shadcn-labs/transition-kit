"use client";

import { MenuIcon } from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import { RailToc } from "@/components/rail-toc";
import type { RailTocItem } from "@/components/rail-toc";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useFeedback } from "@/hooks/use-feedback";
import { cn } from "@/lib/utils";

export const DocsTableOfContents = ({
  toc,
  variant = "list",
  className,
}: {
  toc: {
    title?: React.ReactNode;
    url: string;
    depth: number;
  }[];
  variant?: "dropdown" | "list";
  className?: string;
}) => {
  const [open, setOpen] = useState(false);
  const handleClose = useCallback(() => setOpen(false), []);
  const items = useMemo<RailTocItem[]>(
    () =>
      toc.map((item) => ({
        depth: Math.max(0, item.depth - 2),
        id: item.url.replace("#", ""),
        label: item.title,
      })),
    [toc]
  );
  const playTick = useFeedback({ sound: "tick" });

  if (!toc?.length) {
    return null;
  }

  if (variant === "dropdown") {
    return (
      <DropdownMenu open={open} onOpenChange={setOpen} sounds>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className={cn("h-8 md:h-7", className)}
          >
            <MenuIcon /> On This Page
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          className="no-scrollbar max-h-[70svh]"
        >
          {toc.map((item) => (
            <DropdownMenuItem
              key={item.url}
              asChild
              sound="click"
              onClick={handleClose}
              data-depth={item.depth}
              className="data-[depth=3]:pl-6 data-[depth=4]:pl-8"
            >
              <a href={item.url}>{item.title}</a>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <RailToc
      items={items}
      onSelect={playTick}
      className={cn("px-5 py-5", className)}
    />
  );
};
