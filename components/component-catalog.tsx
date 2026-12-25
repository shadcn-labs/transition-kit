"use client";

import { Lock } from "lucide-react";
import { lazy, memo, Suspense } from "react";
import type { ComponentType, LazyExoticComponent } from "react";

import { ItemCard } from "@/components/item-grid";
import { TransitionStylePreview } from "@/components/transition-preview";
import { useSeen } from "@/hooks/use-seen";
import { cn } from "@/lib/utils";
import { getItem, items } from "@/registry/items";
import { PRO_CATALOG } from "@/registry/pro-catalog";
import type { ProCatalogItem } from "@/registry/pro-catalog";
import { PRO_DEMOS } from "@/registry/pro/__index__";

const ThemeModeSwitchDemo = lazy(async () => {
  const module = await import("@/examples/ui/theme-mode-switch-demo");
  return { default: module.ThemeModeSwitchDemo };
});
const ThemeToggleButtonDemo = lazy(async () => {
  const module = await import("@/examples/ui/theme-toggle-button-demo");
  return { default: module.ThemeToggleButtonDemo };
});

export interface Entry {
  name: string;
  Demo: LazyExoticComponent<ComponentType>;
  hint: string;
  wide?: boolean;
  compact?: boolean;
}

/** Preview height shared by every card in the section galleries. */
export const FIXED_PREVIEW = "aspect-4/3 min-h-72 flex-none";
const FIXED_STAGE = "min-h-0 items-center-safe overflow-y-auto";

/** Sections of the components index. Each one is a heading in index.mdx. */
const SECTIONS = {
  "theme-switches": [
    {
      Demo: ThemeToggleButtonDemo,
      compact: true,
      hint: "Switch the theme",
      name: "theme-toggle-button",
    },
    {
      Demo: ThemeModeSwitchDemo,
      compact: true,
      hint: "Switch the theme",
      name: "theme-mode-switch",
    },
  ],
} satisfies Record<string, Entry[]>;

export type CatalogSectionId = keyof typeof SECTIONS;

export const CATALOG_ENTRIES: Entry[] = Object.values(SECTIONS).flat();

export const DemoCard = memo(function DemoCard({
  name,
  Demo,
  hint,
  wide,
  compact,
  meta,
  fixed,
}: Entry & { meta?: string; fixed?: boolean }) {
  const item = getItem(name);
  const [ref, seen] = useSeen();
  if (!item) {
    return null;
  }

  return (
    <ItemCard
      item={item}
      meta={meta}
      className={cn(wide && !fixed && "sm:col-span-2")}
      preview={
        <div className={cn("flex flex-1 flex-col", fixed && FIXED_PREVIEW)}>
          <div
            ref={ref}
            className={cn(
              "@container flex flex-1 items-center justify-center px-6 pt-6",
              "min-h-64",
              compact && "min-h-36",
              wide && "min-h-80",
              fixed && FIXED_STAGE
            )}
          >
            {seen && (
              <Suspense fallback={null}>
                <Demo />
              </Suspense>
            )}
          </div>
          <p className="text-muted-foreground px-6 pt-4 pb-4 text-center text-xs">
            {hint}
          </p>
        </div>
      }
    />
  );
});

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
        ["page-transition", "page", "page/iris-wipe"],
      ] as const
    ).map(([name, group, preview]) => {
      const item = getItem(name);
      if (!item) {
        return null;
      }
      return (
        <ItemCard
          key={name}
          item={item}
          preview={<TransitionStylePreview name={preview} />}
          meta={`${styleCount(group)} styles`}
        />
      );
    })}
  </div>
);
