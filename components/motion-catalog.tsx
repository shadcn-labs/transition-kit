"use client";

import { Lock } from "lucide-react";
import { Suspense } from "react";

import { DemoCard, useSeen } from "@/components/component-catalog";
import type { Entry } from "@/components/component-catalog";
import { ItemCard } from "@/components/item-grid";
import { ElasticSliderDemo } from "@/examples/motion/elastic-slider-demo";
import { ExpandableTabsDemo } from "@/examples/motion/expandable-tabs-demo";
import { HoldButtonDemo } from "@/examples/motion/hold-button-demo";
import { KanbanBoardDemo } from "@/examples/motion/kanban-board-demo";
import { NotificationCenterDemo } from "@/examples/motion/notification-center-demo";
import { PromptInputDemo } from "@/examples/motion/prompt-input-demo";
import { SearchModalDemo } from "@/examples/motion/search-modal-demo";
import { SnapSheetDemo } from "@/examples/motion/snap-sheet-demo";
import { SortableListDemo } from "@/examples/motion/sortable-list-demo";
import { PRO_CATALOG } from "@/registry/pro-catalog";
import type { ProCatalogItem } from "@/registry/pro-catalog";
import { PRO_DEMOS } from "@/registry/pro/__index__";

/** Sections of the Motion components index. Each one is a heading in content/docs/motion/index.mdx. */
const SECTIONS = {
  "drag-and-drop": [
    {
      Demo: SortableListDemo,
      hint: "Drag a row by its handle",
      name: "motion/sortable-list",
    },
    {
      Demo: KanbanBoardDemo,
      hint: "Drag a card to another column",
      name: "motion/kanban-board",
      wide: true,
    },
  ],
  inputs: [
    {
      Demo: PromptInputDemo,
      hint: "Remove a chip or pick a model",
      name: "motion/prompt-input",
    },
    {
      Demo: ElasticSliderDemo,
      hint: "Drag past either end",
      name: "motion/elastic-slider",
    },
    {
      Demo: HoldButtonDemo,
      hint: "Press and hold",
      name: "motion/hold-button",
    },
  ],
  navigation: [
    {
      Demo: NotificationCenterDemo,
      hint: "Send a test, then read or dismiss",
      name: "motion/notification-center",
    },
    {
      Demo: ExpandableTabsDemo,
      hint: "Pick a tab",
      name: "motion/expandable-tabs",
    },
    {
      Demo: SnapSheetDemo,
      hint: "Open the sheet and drag it",
      name: "motion/snap-sheet",
    },
    {
      Demo: SearchModalDemo,
      hint: "Open it and start typing",
      name: "motion/search-modal",
    },
  ],
} satisfies Record<string, Entry[]>;

export type MotionCatalogSectionId = keyof typeof SECTIONS;

export const MotionCatalogSection = ({
  section,
}: {
  section: MotionCatalogSectionId;
}) => (
  <div className="not-prose mt-6 grid gap-4 sm:grid-cols-2">
    {SECTIONS[section].map((entry: Entry) => (
      <DemoCard key={entry.name} {...entry} />
    ))}
  </div>
);

const ProDemoCard = ({ item }: { item: ProCatalogItem }) => {
  const [ref, seen] = useSeen();
  const Demo = PRO_DEMOS[item.name];
  return (
    <ItemCard
      item={{ ...item, pro: true }}
      className="sm:col-span-2"
      preview={
        <div
          ref={ref}
          className="@container flex min-h-80 flex-1 items-center justify-center p-6"
        >
          {Demo ? (
            seen && (
              <Suspense fallback={null}>
                <Demo />
              </Suspense>
            )
          ) : (
            <span className="text-muted-foreground flex flex-col items-center gap-2 text-sm">
              <Lock className="size-5" aria-hidden />
              Live preview is available on transition-kit.space.
            </span>
          )}
        </div>
      }
    />
  );
};

export const MotionProSection = () => (
  <div className="not-prose mt-6 grid gap-4 sm:grid-cols-2">
    {PRO_CATALOG.filter((item) => item.name.startsWith("motion/")).map(
      (item) => (
        <ProDemoCard key={item.name} item={item} />
      )
    )}
  </div>
);
