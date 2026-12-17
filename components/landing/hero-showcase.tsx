import { Link } from "@tanstack/react-router";
import { ArrowUpRightIcon } from "lucide-react";
import type { ComponentType } from "react";

import { MorphingPopoverDemo } from "@/examples/ui/morphing-popover-demo";
import { SelectDemo } from "@/examples/ui/select-demo";
import { StatusButtonDemo } from "@/examples/ui/status-button-demo";
import { getItem } from "@/registry/items";

const TILES: { Demo: ComponentType; name: string }[] = [
  { Demo: SelectDemo, name: "select" },
  { Demo: MorphingPopoverDemo, name: "morphing-popover" },
  { Demo: StatusButtonDemo, name: "status-button" },
];

export const HeroShowcase = () => (
  <div className="rise bg-border grid gap-px border-t [--i:4] md:grid-cols-3">
    {TILES.map(({ Demo, name }) => (
      <div
        key={name}
        className="bg-background relative flex min-h-80 items-center justify-center p-6 pt-12"
      >
        <Link
          to="/docs/$"
          params={{ _splat: `components/${name}` }}
          viewTransition={{ types: ["nav-forward"] }}
          className="group text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 absolute top-3 left-4 inline-flex items-center gap-1 rounded-sm text-xs font-medium transition-colors outline-none focus-visible:ring-[3px]"
        >
          {getItem(name)?.title ?? name}
          <ArrowUpRightIcon
            aria-hidden="true"
            className="size-3 transition-transform group-hover:translate-x-px group-hover:-translate-y-px"
          />
        </Link>
        <div className="@container flex w-full justify-center">
          <Demo />
        </div>
      </div>
    ))}
  </div>
);
