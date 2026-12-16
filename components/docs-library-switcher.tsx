"use client";

import { Link } from "@tanstack/react-router";
import {
  CheckIcon,
  ChevronsUpDownIcon,
  Layers2Icon,
  OrbitIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DOCS_LIBRARIES } from "@/constants/nav";
import type { DocsLibrary } from "@/lib/docs";
import { cn } from "@/lib/utils";
import { items } from "@/registry/items";
import { PRO_CATALOG } from "@/registry/pro-catalog";

const ICONS: Record<DocsLibrary, LucideIcon> = {
  motion: OrbitIcon,
  "view-transitions": Layers2Icon,
};

const isMotion = (name: string) => name.startsWith("motion/");

const COUNTS: Record<DocsLibrary, number> = {
  motion:
    items.filter((item) => item.group === "motion").length +
    PRO_CATALOG.filter((item) => isMotion(item.name)).length,
  "view-transitions":
    items.filter((item) => item.group !== "motion" && item.kind !== "core")
      .length + PRO_CATALOG.filter((item) => !isMotion(item.name)).length,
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
      <DropdownMenuTrigger asChild>
        <Button
          variant="secondary"
          data-slot="docs-library-switcher"
          aria-label={`Component library: ${current?.name}`}
          className={cn(
            "bg-surface text-surface-foreground dark:bg-card data-[state=open]:bg-secondary/80 h-8 w-full justify-start gap-2 rounded-lg px-2.5 font-normal shadow-none",
            className
          )}
        >
          <CurrentIcon
            aria-hidden="true"
            className="text-muted-foreground size-4"
          />
          <span className="min-w-0 flex-1 truncate text-left font-medium">
            {current?.name}
          </span>
          <ChevronsUpDownIcon
            aria-hidden="true"
            className="text-muted-foreground size-3.5"
          />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        collisionPadding={8}
        className="w-(--radix-dropdown-menu-trigger-width) min-w-52"
      >
        <DropdownMenuLabel className="text-muted-foreground text-xs font-medium">
          Component library
        </DropdownMenuLabel>
        {DOCS_LIBRARIES.map(({ href, id, name }) => {
          const active = id === library;
          const Icon = ICONS[id];
          const to: string = href;
          return (
            <DropdownMenuItem key={id} asChild sound="click">
              <Link
                to={to}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                viewTransition={{ types: ["nav-sidebar"] }}
                className={cn(active && "font-medium")}
              >
                <Icon aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{name}</span>
                <span className="text-muted-foreground/70 text-xs font-normal tabular-nums">
                  {COUNTS[id]}
                </span>
                <CheckIcon
                  aria-hidden="true"
                  className={cn(!active && "invisible")}
                />
              </Link>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
