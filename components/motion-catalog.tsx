"use client";

import { DemoCard } from "@/components/component-catalog";
import type { Entry } from "@/components/component-catalog";
import { BloomMenuDemo } from "@/examples/motion/bloom-menu-demo";
import { ElasticSliderDemo } from "@/examples/motion/elastic-slider-demo";
import { ExpandableTabsDemo } from "@/examples/motion/expandable-tabs-demo";
import { HoldButtonDemo } from "@/examples/motion/hold-button-demo";
import { MagneticButtonDemo } from "@/examples/motion/magnetic-button-demo";
import { PullToRefreshDemo } from "@/examples/motion/pull-to-refresh-demo";
import { SnapSheetDemo } from "@/examples/motion/snap-sheet-demo";
import { SortableListDemo } from "@/examples/motion/sortable-list-demo";
import { SwipeActionsDemo } from "@/examples/motion/swipe-actions-demo";
import { SwipeDeckDemo } from "@/examples/motion/swipe-deck-demo";
import { TiltCardDemo } from "@/examples/motion/tilt-card-demo";
import { WheelPickerDemo } from "@/examples/motion/wheel-picker-demo";

/** Sections of the Motion components index. Each one is a heading in content/docs/motion/index.mdx. */
const SECTIONS = {
  gestures: [
    {
      Demo: SwipeDeckDemo,
      hint: "Drag a card left or right",
      name: "motion/swipe-deck",
    },
    {
      Demo: SortableListDemo,
      hint: "Drag a row by its handle",
      name: "motion/sortable-list",
    },
    {
      Demo: SwipeActionsDemo,
      hint: "Swipe a message left",
      name: "motion/swipe-actions",
    },
    {
      Demo: PullToRefreshDemo,
      hint: "Pull the feed down",
      name: "motion/pull-to-refresh",
    },
  ],
  inputs: [
    {
      Demo: WheelPickerDemo,
      hint: "Flick or scroll a wheel",
      name: "motion/wheel-picker",
    },
    {
      Demo: ElasticSliderDemo,
      hint: "Drag past either end",
      name: "motion/elastic-slider",
    },
  ],
  "micro-interactions": [
    {
      Demo: MagneticButtonDemo,
      hint: "Bring the pointer close",
      name: "motion/magnetic-button",
    },
    {
      Demo: TiltCardDemo,
      hint: "Move over the card",
      name: "motion/tilt-card",
    },
    { Demo: BloomMenuDemo, hint: "Open the menu", name: "motion/bloom-menu" },
    {
      Demo: HoldButtonDemo,
      hint: "Press and hold",
      name: "motion/hold-button",
    },
  ],
  navigation: [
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
