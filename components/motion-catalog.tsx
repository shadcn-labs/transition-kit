"use client";

import { Lock } from "lucide-react";
import { Suspense } from "react";

import { DemoCard, useSeen } from "@/components/component-catalog";
import type { Entry } from "@/components/component-catalog";
import { ItemCard } from "@/components/item-grid";
import { AccordionDemo } from "@/examples/motion/accordion-demo";
import { AttachmentsDemo } from "@/examples/motion/attachments-demo";
import { Button3DDemo } from "@/examples/motion/button-3d-demo";
import { ElasticSliderDemo } from "@/examples/motion/elastic-slider-demo";
import { ExpandableTabsDemo } from "@/examples/motion/expandable-tabs-demo";
import { FilterGridDemo } from "@/examples/motion/filter-grid-demo";
import { HoldButtonDemo } from "@/examples/motion/hold-button-demo";
import { MorphingPopoverDemo } from "@/examples/motion/morphing-popover-demo";
import { NotificationCenterDemo } from "@/examples/motion/notification-center-demo";
import { ParallaxCarouselDemo } from "@/examples/motion/parallax-carousel-demo";
import { PromptComposerDemo } from "@/examples/motion/prompt-composer-demo";
import { PromptInputDemo } from "@/examples/motion/prompt-input-demo";
import { SearchModalDemo } from "@/examples/motion/search-modal-demo";
import { SelectDemo } from "@/examples/motion/select-demo";
import { PRO_CATALOG } from "@/registry/pro-catalog";
import type { ProCatalogItem } from "@/registry/pro-catalog";
import { PRO_DEMOS } from "@/registry/pro/__index__";

/** Sections of the Motion components index. Each one is a heading in content/docs/motion/index.mdx. */
const SECTIONS = {
  collections: [
    {
      Demo: FilterGridDemo,
      hint: "Filter, search or switch to list",
      name: "motion/filter-grid",
      wide: true,
    },
  ],
  inputs: [
    {
      Demo: PromptComposerDemo,
      hint: "Drop a file, type @ or /",
      name: "motion/prompt-composer",
      wide: true,
    },
    {
      Demo: AttachmentsDemo,
      hint: "Drag a file in or remove one",
      name: "motion/attachments",
      wide: true,
    },
    {
      Demo: SelectDemo,
      hint: "Pick an option",
      name: "motion/select",
    },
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
    {
      Demo: Button3DDemo,
      hint: "Hover and press",
      name: "motion/button-3d",
    },
  ],
  media: [
    {
      Demo: ParallaxCarouselDemo,
      hint: "Click a card, drag, or wait",
      name: "motion/parallax-carousel",
      wide: true,
    },
  ],
  morphs: [
    {
      Demo: MorphingPopoverDemo,
      hint: "Open the popover",
      name: "motion/morphing-popover",
    },
    { Demo: AccordionDemo, hint: "Open a section", name: "motion/accordion" },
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
      Demo: SearchModalDemo,
      hint: "Open it and start typing",
      name: "motion/search-modal",
    },
  ],
} satisfies Record<string, Entry[]>;

export type MotionCatalogSectionId = keyof typeof SECTIONS;

export const MOTION_CATALOG_ENTRIES: Entry[] = Object.values(SECTIONS).flat();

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
