import { Link } from "@tanstack/react-router";
import { ArrowRightIcon } from "lucide-react";
import type { ComponentType } from "react";

import { SectionHeading } from "@/components/landing/section-heading";
import { ROUTES } from "@/constants/routes";
import { NotificationCenterDemo } from "@/examples/motion/notification-center-demo";
import { PromptInputDemo } from "@/examples/motion/prompt-input-demo";
import { SearchModalDemo } from "@/examples/motion/search-modal-demo";
import { SortableListDemo } from "@/examples/motion/sortable-list-demo";
import { FilterGridDemo } from "@/examples/ui/filter-grid-demo";
import { StatusButtonDemo } from "@/examples/ui/status-button-demo";
import { docsSplatForItem } from "@/lib/docs";
import { cn } from "@/lib/utils";
import { getItem } from "@/registry/items";

/** Live demos on the home page. `wide` tiles span two columns on large screens. */
const TILES: { name: string; Demo: ComponentType; wide?: boolean }[] = [
  {
    Demo: NotificationCenterDemo,
    name: "motion/notification-center",
    wide: true,
  },
  { Demo: SortableListDemo, name: "motion/sortable-list" },
  { Demo: PromptInputDemo, name: "motion/prompt-input", wide: true },
  { Demo: SearchModalDemo, name: "motion/search-modal" },
  { Demo: FilterGridDemo, name: "filter-grid", wide: true },
  { Demo: StatusButtonDemo, name: "status-button" },
];

export const HomeGallery = () => (
  <section className="rail">
    <SectionHeading
      title="Click around. It's all live."
      description="Every cell is the real component, running on React's <ViewTransition> or Motion. Nothing here is a recording."
    />
    <div>
      <div className="bg-border grid gap-px lg:grid-cols-3">
        {TILES.map(({ Demo, name, wide }) => {
          const item = getItem(name);
          return (
            <article
              key={name}
              className={cn(
                "bg-background flex min-w-0 flex-col",
                wide && "lg:col-span-2"
              )}
            >
              <div className="@container flex min-h-80 flex-1 items-center justify-center p-6">
                <Demo />
              </div>
              <Link
                to="/docs/$"
                params={{ _splat: docsSplatForItem(name) }}
                viewTransition={{ types: ["nav-forward"] }}
                className="group hover:bg-muted/40 focus-visible:ring-ring/50 flex items-center justify-between gap-3 border-t px-4 py-3 text-sm transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-inset"
              >
                <span className="min-w-0">
                  <span className="flex items-center gap-2 font-medium">
                    {item?.title ?? name}
                    {item?.group === "motion" && (
                      <span className="border-border bg-muted/60 text-muted-foreground inline-flex h-5 items-center rounded-md border px-1.5 text-xs font-medium">
                        Motion
                      </span>
                    )}
                  </span>
                  <span className="text-muted-foreground hidden line-clamp-2 sm:block">
                    {item?.description}
                  </span>
                </span>
                <ArrowRightIcon
                  className="text-muted-foreground group-hover:text-brand size-4 shrink-0 transition-[color,transform] group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </article>
          );
        })}
      </div>
    </div>
    <Link
      to="/docs/$"
      params={{
        _splat: ROUTES.DOCS_COMPONENTS.slice(ROUTES.DOCS.length + 1),
      }}
      viewTransition={{ types: ["nav-forward"] }}
      className="group text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 flex items-center justify-center gap-1.5 border-t py-4 text-sm transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-inset"
    >
      Browse all components
      <ArrowRightIcon
        className="size-3.5 transition-transform group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </Link>
  </section>
);
