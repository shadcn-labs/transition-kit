import { Link } from "@tanstack/react-router";
import { ArrowRightIcon } from "lucide-react";
import type { ComponentType } from "react";

import { SectionHeading } from "@/components/landing/section-heading";
import { ROUTES } from "@/constants/routes";
import { MagneticButtonDemo } from "@/examples/motion/magnetic-button-demo";
import { SortableListDemo } from "@/examples/motion/sortable-list-demo";
import { SwipeActionsDemo } from "@/examples/motion/swipe-actions-demo";
import { SwipeDeckDemo } from "@/examples/motion/swipe-deck-demo";
import { TiltCardDemo } from "@/examples/motion/tilt-card-demo";
import { WheelPickerDemo } from "@/examples/motion/wheel-picker-demo";
import { AddToCartDemo } from "@/examples/ui/add-to-cart-demo";
import { KanbanBoardDemo } from "@/examples/ui/kanban-board-demo";
import { NumberFlipDemo } from "@/examples/ui/number-flip-demo";
import { TextMorphDemo } from "@/examples/ui/text-morph-demo";
import { docsSplatForItem } from "@/lib/docs";
import { cn } from "@/lib/utils";
import { getItem } from "@/registry/items";

/** Live demos on the home page. `wide` tiles span two columns on large screens. */
const TILES: { name: string; Demo: ComponentType; wide?: boolean }[] = [
  { Demo: SortableListDemo, name: "motion/sortable-list" },
  { Demo: KanbanBoardDemo, name: "kanban-board", wide: true },
  { Demo: SwipeDeckDemo, name: "motion/swipe-deck" },
  { Demo: TextMorphDemo, name: "text-morph" },
  { Demo: TiltCardDemo, name: "motion/tilt-card" },
  { Demo: AddToCartDemo, name: "add-to-cart", wide: true },
  { Demo: SwipeActionsDemo, name: "motion/swipe-actions" },
  { Demo: WheelPickerDemo, name: "motion/wheel-picker" },
  { Demo: NumberFlipDemo, name: "number-flip" },
  { Demo: MagneticButtonDemo, name: "motion/magnetic-button" },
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
