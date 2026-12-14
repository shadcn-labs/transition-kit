"use client";

import { Link } from "@tanstack/react-router";
import { ChevronsUpDownIcon, Layers2Icon, OrbitIcon } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DOCS_LIBRARIES } from "@/constants/nav";
import type { DocsLibrary } from "@/lib/docs";
import { cn } from "@/lib/utils";
import { items } from "@/registry/items";

const ICONS: Record<DocsLibrary, LucideIcon> = {
  motion: OrbitIcon,
  "view-transitions": Layers2Icon,
};

const COUNTS: Record<DocsLibrary, number> = {
  motion: items.filter((item) => item.group === "motion").length,
  "view-transitions": items.filter(
    (item) => item.group !== "motion" && item.kind !== "core"
  ).length,
};

export const DocsLibrarySwitcher = ({
  library,
  onNavigate,
  className,
}: {
  library: DocsLibrary;
  onNavigate?: () => void;
  className?: string;
}) => {
  const current = DOCS_LIBRARIES.find(({ id }) => id === library);
  const CurrentIcon = ICONS[library];

  return (
    <DropdownMenu sounds>
      <DropdownMenuTrigger
        data-slot="docs-library-switcher"
        aria-label={`Component library: ${current?.name}`}
        className={cn(
          "border-border/60 bg-card hover:bg-muted/60 focus-visible:ring-ring/50 data-[state=open]:bg-muted/60 flex h-9 w-full items-center gap-2 rounded-lg border px-2.5 text-left text-sm font-medium transition-colors outline-none focus-visible:ring-2",
          className
        )}
      >
        <CurrentIcon
          aria-hidden="true"
          className="text-muted-foreground size-4 shrink-0"
        />
        <span className="min-w-0 flex-1 truncate">{current?.name}</span>
        <ChevronsUpDownIcon
          aria-hidden="true"
          className="text-muted-foreground size-3.5 shrink-0"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="border-border/60 w-(--radix-dropdown-menu-trigger-width) rounded-lg p-1 shadow-[0_8px_30px_-12px_rgb(0_0_0/0.15)]"
      >
        {DOCS_LIBRARIES.map(({ href, id, name }) => {
          const active = id === library;
          const Icon = ICONS[id];
          const to: string = href;
          return (
            <DropdownMenuItem
              key={id}
              asChild
              className={cn(
                "h-8 gap-2 rounded-md px-2",
                active && "bg-muted font-medium"
              )}
            >
              <Link
                to={to}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                viewTransition={{ types: ["nav-sidebar"] }}
              >
                <Icon aria-hidden="true" className="size-4" />
                <span className="min-w-0 flex-1 truncate">{name}</span>
                <span className="text-muted-foreground/70 text-xs font-normal tabular-nums">
                  {COUNTS[id]}
                </span>
              </Link>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
