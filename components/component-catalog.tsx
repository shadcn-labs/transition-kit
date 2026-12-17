"use client";

import { Lock } from "lucide-react";
import { Suspense, useEffect, useRef, useState } from "react";
import type { ComponentType } from "react";

import { ItemCard } from "@/components/item-grid";
import { AccordionDemo } from "@/examples/ui/accordion-demo";
import { AnimatedListDemo } from "@/examples/ui/animated-list-demo";
import { FilterGridDemo } from "@/examples/ui/filter-grid-demo";
import { MorphingPopoverDemo } from "@/examples/ui/morphing-popover-demo";
import { PaginationDemo } from "@/examples/ui/pagination-demo";
import { ProductGalleryDemo } from "@/examples/ui/product-gallery-demo";
import { SelectDemo } from "@/examples/ui/select-demo";
import { StatusButtonDemo } from "@/examples/ui/status-button-demo";
import { ThemeModeSwitchDemo } from "@/examples/ui/theme-mode-switch-demo";
import { ThemeToggleButtonDemo } from "@/examples/ui/theme-toggle-button-demo";
import { cn } from "@/lib/utils";
import { getItem, items } from "@/registry/items";
import { PRO_CATALOG } from "@/registry/pro-catalog";
import type { ProCatalogItem } from "@/registry/pro-catalog";
import { PRO_DEMOS } from "@/registry/pro/__index__";

export interface Entry {
  name: string;
  Demo: ComponentType;
  hint: string;
  wide?: boolean;
}

/** Sections of the components index. Each one is a heading in index.mdx. */
const SECTIONS = {
  collections: [
    {
      Demo: AnimatedListDemo,
      hint: "Shuffle or sort the list",
      name: "animated-list",
      wide: true,
    },
    {
      Demo: FilterGridDemo,
      hint: "Filter, search or switch to list",
      name: "filter-grid",
      wide: true,
    },
    {
      Demo: ProductGalleryDemo,
      hint: "Pick a photo",
      name: "product-gallery",
      wide: true,
    },
  ],
  controls: [
    { Demo: SelectDemo, hint: "Pick an option", name: "select" },
    { Demo: PaginationDemo, hint: "Change the page", name: "pagination" },
    { Demo: StatusButtonDemo, hint: "Press the button", name: "status-button" },
  ],
  morphs: [
    {
      Demo: MorphingPopoverDemo,
      hint: "Open the popover",
      name: "morphing-popover",
    },
    { Demo: AccordionDemo, hint: "Open a section", name: "accordion" },
  ],
  "theme-switches": [
    {
      Demo: ThemeToggleButtonDemo,
      hint: "Switch the theme",
      name: "theme-toggle-button",
    },
    {
      Demo: ThemeModeSwitchDemo,
      hint: "Switch the theme",
      name: "theme-mode-switch",
    },
  ],
} satisfies Record<string, Entry[]>;

export type CatalogSectionId = keyof typeof SECTIONS;

export const useSeen = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || seen) {
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px 0px" }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [seen]);

  return [ref, seen] as const;
};

export const DemoCard = ({ name, Demo, hint, wide }: Entry) => {
  const item = getItem(name);
  const [ref, seen] = useSeen();
  if (!item) {
    return null;
  }

  return (
    <ItemCard
      item={item}
      className={cn(wide && "sm:col-span-2")}
      preview={
        <div className="flex flex-1 flex-col">
          <div
            ref={ref}
            className={cn(
              "@container flex flex-1 items-center justify-center px-6 pt-6",
              wide ? "min-h-80" : "min-h-64"
            )}
          >
            {seen && <Demo />}
          </div>
          <p className="text-muted-foreground px-6 pt-4 pb-4 text-center text-xs">
            {hint}
          </p>
        </div>
      }
    />
  );
};

const ProCard = ({ item }: { item: ProCatalogItem }) => {
  const [ref, seen] = useSeen();
  const Demo = PRO_DEMOS[item.name];
  return (
    <ItemCard
      item={{ ...item, pro: true }}
      preview={
        <div
          ref={ref}
          className="@container flex min-h-64 flex-1 items-center justify-center p-6"
        >
          {Demo && seen ? (
            <Suspense fallback={null}>
              <Demo />
            </Suspense>
          ) : (
            <Lock className="text-muted-foreground size-5" aria-hidden />
          )}
        </div>
      }
    />
  );
};

export const ProCatalogSection = () => (
  <div className="not-prose mt-6 grid gap-4 sm:grid-cols-2">
    {PRO_CATALOG.filter((item) => !item.name.startsWith("motion/")).map(
      (item) => (
        <ProCard key={item.name} item={item} />
      )
    )}
  </div>
);

export const CatalogSection = ({ section }: { section: CatalogSectionId }) => (
  <div className="not-prose mt-6 grid gap-4 sm:grid-cols-2">
    {SECTIONS[section].map((entry: Entry) => (
      <DemoCard key={entry.name} {...entry} />
    ))}
  </div>
);

const styleCount = (group: "theme" | "page") =>
  items.filter((item) => item.group === group && item.kind === "style").length;

export const TransitionHubs = () => (
  <div className="not-prose mt-6 grid gap-4 sm:grid-cols-2">
    {(
      [
        ["theme-transition", "theme", "theme/circle-reveal"],
        ["page-transition", "page", "page/slide"],
      ] as const
    ).map(([name, group, preview]) => {
      const item = getItem(name);
      const video = getItem(preview)?.video;
      if (!item) {
        return null;
      }
      return (
        <ItemCard
          key={name}
          item={item}
          video={video}
          meta={`${styleCount(group)} styles`}
        />
      );
    })}
  </div>
);
