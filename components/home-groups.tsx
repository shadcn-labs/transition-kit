import { Link } from "@tanstack/react-router";
import { ArrowRightIcon } from "lucide-react";

import { ROUTES } from "@/constants/routes";
import { items } from "@/registry/items";
import type { ItemGroup } from "@/registry/items";

const count = (group: ItemGroup) =>
  items.filter(
    (item) =>
      item.group === group &&
      item.kind !== "core" &&
      !(group === "ui" && item.name.startsWith("theme-"))
  ).length;

const GROUPS = [
  {
    description:
      "Tabs, selects, docks, modals and boards whose parts glide, morph and slide between states.",
    group: "ui",
    label: "UI components",
    path: ROUTES.DOCS_COMPONENTS.slice(ROUTES.DOCS.length + 1),
  },
  {
    description:
      "Light to dark with a reveal, wipe or ripple from wherever the user clicked.",
    group: "theme",
    label: "Theme transitions",
    path: "components/theme-transition",
  },
  {
    description:
      "Route changes that slide, fold or flip, with forward and back built in.",
    group: "page",
    label: "Page transitions",
    path: "components/page-transition",
  },
  {
    description:
      "A second library of animated components built with Motion, with Pro components and blocks on the way.",
    group: "motion",
    label: "Motion components",
    path: ROUTES.DOCS_MOTION.slice(ROUTES.DOCS.length + 1),
  },
] as const;

export const HomeGroups = () => (
  <section className="rail">
    <div className="grid md:grid-cols-2 lg:grid-cols-4">
      {GROUPS.map(({ description, group, label, path }) => (
        <Link
          key={group}
          to="/docs/$"
          params={{ _splat: path }}
          viewTransition={{ types: ["nav-forward"] }}
          className="group hover:bg-muted/40 border-b last:border-b-0 md:odd:border-r md:nth-3:border-b-0 lg:border-r lg:border-b-0 lg:last:border-r-0 focus-visible:ring-ring/50 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 px-4 py-5 transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-inset md:flex md:flex-col md:gap-3 md:p-8"
        >
          <span className="text-brand text-glow row-span-2 text-4xl font-normal tracking-tight tabular-nums md:text-5xl">
            {count(group)}
          </span>
          <span className="flex items-center gap-1.5 text-sm font-medium">
            {label}
            <ArrowRightIcon
              className="text-muted-foreground size-3.5 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
          <span className="text-muted-foreground text-sm leading-relaxed">
            {description}
          </span>
        </Link>
      ))}
    </div>
  </section>
);
