"use client";

import { useMemo, useState } from "react";

import { CATALOG_ENTRIES, DemoCard } from "@/components/component-catalog";
import type { Entry } from "@/components/component-catalog";
import {
  MOTION_CATALOG_ENTRIES,
  ProDemoCard,
} from "@/components/motion-catalog";
import { PreviewCard } from "@/components/preview-card";
import { hasPreview } from "@/lib/previews";
import type { SiteSectionItem } from "@/lib/sections";
import { cn } from "@/lib/utils";
import { getItem } from "@/registry/items";
import { PRO_CATALOG } from "@/registry/pro-catalog";

const ENTRIES = new Map<string, Entry>(
  [...CATALOG_ENTRIES, ...MOTION_CATALOG_ENTRIES].map((entry) => [
    entry.name,
    entry,
  ])
);

const CHIP =
  "focus-visible:ring-ring/50 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-sm transition-colors outline-none focus-visible:ring-[3px]";

export const SectionGallery = ({ items }: { items: SiteSectionItem[] }) => {
  const [category, setCategory] = useState("All");

  const categories = useMemo(
    () => ["All", ...new Set(items.map((item) => item.category).toSorted())],
    [items]
  );

  const visible = items.filter(
    (item) => category === "All" || item.category === category
  );

  return (
    <div className="flex flex-col gap-6 px-4 py-8 md:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Category"
          className="flex flex-wrap gap-1.5"
        >
          {categories.map((name) => {
            const count =
              name === "All"
                ? items.length
                : items.filter((item) => item.category === name).length;
            return (
              <button
                key={name}
                type="button"
                aria-pressed={category === name}
                onClick={() => setCategory(name)}
                className={cn(
                  CHIP,
                  category === name
                    ? "bg-foreground text-background border-transparent"
                    : "text-muted-foreground hover:text-foreground hover:border-foreground/20"
                )}
              >
                {name}
                <span
                  className={cn(
                    "text-xs tabular-nums",
                    category === name
                      ? "text-background/60"
                      : "text-muted-foreground/70"
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      {visible.length > 0 ? (
        <div className="not-prose grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((item) => {
            const pro = PRO_CATALOG.find(({ name }) => name === item.name);
            const source = pro ? { ...pro, pro: true } : getItem(item.name);
            if (source && hasPreview(item.name)) {
              return <PreviewCard key={item.name} item={source} />;
            }
            const entry = ENTRIES.get(item.name);
            if (entry) {
              return <DemoCard key={item.name} {...entry} fixed />;
            }
            return pro ? (
              <ProDemoCard key={item.name} item={pro} fixed />
            ) : null;
          })}
        </div>
      ) : (
        <p className="text-muted-foreground py-16 text-center text-sm">
          Nothing here yet with these filters.
        </p>
      )}
      <p role="status" className="sr-only">
        {`${visible.length} shown`}
      </p>
    </div>
  );
};
