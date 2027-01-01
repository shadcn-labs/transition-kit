"use client";

import { Lock } from "lucide-react";
import { lazy, Suspense } from "react";

import { DemoCard, FIXED_PREVIEW } from "@/components/component-catalog";
import type { Entry } from "@/components/component-catalog";
import { ItemCard } from "@/components/item-grid";
import { useSeen } from "@/hooks/use-seen";
import { cn } from "@/lib/utils";
import { PRO_CATALOG } from "@/registry/pro-catalog";
import type { ProCatalogItem } from "@/registry/pro-catalog";
import { PRO_DEMOS } from "@/registry/pro/__index__";

const AccordionDemo = lazy(async () => {
  const module = await import("@/examples/motion/accordion-demo");
  return { default: module.AccordionDemo };
});
const AttachmentsDemo = lazy(async () => {
  const module = await import("@/examples/motion/attachments-demo");
  return { default: module.AttachmentsDemo };
});
const Button3DDemo = lazy(async () => {
  const module = await import("@/examples/motion/button-3d-demo");
  return { default: module.Button3DDemo };
});
const CustomerStoriesDemo = lazy(async () => {
  const module = await import("@/examples/motion/customer-stories-demo");
  return { default: module.CustomerStoriesDemo };
});
const DepthFieldDemo = lazy(async () => {
  const module = await import("@/examples/motion/depth-field-demo");
  return { default: module.DepthFieldDemo };
});
const ElasticSliderDemo = lazy(async () => {
  const module = await import("@/examples/motion/elastic-slider-demo");
  return { default: module.ElasticSliderDemo };
});
const TrustLineDemo = lazy(async () => {
  const module = await import("@/examples/motion/trust-line-demo");
  return { default: module.TrustLineDemo };
});
const TokenTilesDemo = lazy(async () => {
  const module = await import("@/examples/motion/token-tiles-demo");
  return { default: module.TokenTilesDemo };
});
const RangeCaliperDemo = lazy(async () => {
  const module = await import("@/examples/motion/range-caliper-demo");
  return { default: module.RangeCaliperDemo };
});
const SpecScanDemo = lazy(async () => {
  const module = await import("@/examples/motion/spec-scan-demo");
  return { default: module.SpecScanDemo };
});
const CourierRouteDemo = lazy(async () => {
  const module = await import("@/examples/motion/courier-route-demo");
  return { default: module.CourierRouteDemo };
});
const LogoStampsDemo = lazy(async () => {
  const module = await import("@/examples/motion/logo-stamps-demo");
  return { default: module.LogoStampsDemo };
});
const ZipperLoaderDemo = lazy(async () => {
  const module = await import("@/examples/motion/zipper-loader-demo");
  return { default: module.ZipperLoaderDemo };
});
const HoldButtonDemo = lazy(async () => {
  const module = await import("@/examples/motion/hold-button-demo");
  return { default: module.HoldButtonDemo };
});
const MeltTextDemo = lazy(async () => {
  const module = await import("@/examples/motion/melt-text-demo");
  return { default: module.MeltTextDemo };
});
const NightfallDemo = lazy(async () => {
  const module = await import("@/examples/motion/nightfall-demo");
  return { default: module.NightfallDemo };
});
const MorphingPopoverDemo = lazy(async () => {
  const module = await import("@/examples/motion/morphing-popover-demo");
  return { default: module.MorphingPopoverDemo };
});
const NotificationCenterDemo = lazy(async () => {
  const module = await import("@/examples/motion/notification-center-demo");
  return { default: module.NotificationCenterDemo };
});
const ParallaxCarouselDemo = lazy(async () => {
  const module = await import("@/examples/motion/parallax-carousel-demo");
  return { default: module.ParallaxCarouselDemo };
});
const PatchBayDemo = lazy(async () => {
  const module = await import("@/examples/motion/patch-bay-demo");
  return { default: module.PatchBayDemo };
});
const PromptComposerDemo = lazy(async () => {
  const module = await import("@/examples/motion/prompt-composer-demo");
  return { default: module.PromptComposerDemo };
});
const PromptInputDemo = lazy(async () => {
  const module = await import("@/examples/motion/prompt-input-demo");
  return { default: module.PromptInputDemo };
});
const SearchModalDemo = lazy(async () => {
  const module = await import("@/examples/motion/search-modal-demo");
  return { default: module.SearchModalDemo };
});
const SelectDemo = lazy(async () => {
  const module = await import("@/examples/motion/select-demo");
  return { default: module.SelectDemo };
});
const SymbioteTextDemo = lazy(async () => {
  const module = await import("@/examples/motion/symbiote-text-demo");
  return { default: module.SymbioteTextDemo };
});
const TrafficGlobeDemo = lazy(async () => {
  const module = await import("@/examples/motion/traffic-globe-demo");
  return { default: module.TrafficGlobeDemo };
});

const FoggedGlassDemo = lazy(async () => {
  const module = await import("@/examples/motion/fogged-glass-demo");
  return { default: module.FoggedGlassDemo };
});
const SheetPileDemo = lazy(async () => {
  const module = await import("@/examples/motion/sheet-pile-demo");
  return { default: module.SheetPileDemo };
});
const LiftDoorsDemo = lazy(async () => {
  const module = await import("@/examples/motion/lift-doors-demo");
  return { default: module.LiftDoorsDemo };
});
const SlideReelDemo = lazy(async () => {
  const module = await import("@/examples/motion/slide-reel-demo");
  return { default: module.SlideReelDemo };
});
const ConcertinaMenuDemo = lazy(async () => {
  const module = await import("@/examples/motion/concertina-menu-demo");
  return { default: module.ConcertinaMenuDemo };
});
const ElbowRoomDemo = lazy(async () => {
  const module = await import("@/examples/motion/elbow-room-demo");
  return { default: module.ElbowRoomDemo };
});

/** Sections of the Motion components index. Each one is a heading in content/docs/motion/index.mdx. */
const SECTIONS = {
  collections: [
    {
      Demo: CustomerStoriesDemo,
      hint: "Drag, or press a portrait",
      name: "motion/customer-stories",
      wide: true,
    },
  ],
  data: [
    {
      Demo: TokenTilesDemo,
      hint: "Turn an agent off, or hover a day",
      name: "motion/token-tiles",
      wide: true,
    },
    {
      Demo: RangeCaliperDemo,
      hint: "Drag across the chart",
      name: "motion/range-caliper",
      wide: true,
    },
    {
      Demo: ZipperLoaderDemo,
      hint: "Drag the progress both ways",
      name: "motion/zipper-loader",
      wide: true,
    },
    {
      Demo: TrafficGlobeDemo,
      hint: "Drag the globe or pick a city",
      name: "motion/traffic-globe",
      wide: true,
    },
    {
      Demo: SpecScanDemo,
      hint: "Point at a spec",
      name: "motion/spec-scan",
      wide: true,
    },
  ],
  inputs: [
    {
      Demo: TrustLineDemo,
      hint: "Drag the line up or down",
      name: "motion/trust-line",
      wide: true,
    },
    {
      Demo: CourierRouteDemo,
      hint: "Pick a delivery option",
      name: "motion/courier-route",
      wide: true,
    },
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
      Demo: PatchBayDemo,
      hint: "Drag a plug into a socket",
      name: "motion/patch-bay",
      wide: true,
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
      Demo: FoggedGlassDemo,
      hint: "Wipe the glass",
      name: "motion/fogged-glass",
      wide: true,
    },
    {
      Demo: SheetPileDemo,
      hint: "Scroll inside the frame",
      name: "motion/sheet-pile",
      wide: true,
    },
    {
      Demo: LiftDoorsDemo,
      hint: "Scroll inside the frame",
      name: "motion/lift-doors",
      wide: true,
    },
    {
      Demo: SlideReelDemo,
      hint: "Turn the reel",
      name: "motion/slide-reel",
      wide: true,
    },
    {
      Demo: ParallaxCarouselDemo,
      hint: "Click a card, drag, or wait",
      name: "motion/parallax-carousel",
      wide: true,
    },
    {
      Demo: DepthFieldDemo,
      hint: "Scroll or drag to fly through",
      name: "motion/depth-field",
      wide: true,
    },
    {
      Demo: LogoStampsDemo,
      hint: "Scroll inside the frame",
      name: "motion/logo-stamps",
      wide: true,
    },
    {
      Demo: NightfallDemo,
      hint: "Scroll inside the frame",
      name: "motion/nightfall",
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
      Demo: ConcertinaMenuDemo,
      hint: "Open the menu",
      name: "motion/concertina-menu",
      wide: true,
    },
    {
      Demo: NotificationCenterDemo,
      hint: "Send a test, then read or dismiss",
      name: "motion/notification-center",
    },
    {
      Demo: SearchModalDemo,
      hint: "Open it and start typing",
      name: "motion/search-modal",
    },
  ],
  text: [
    {
      Demo: ElbowRoomDemo,
      hint: "Move across the letters",
      name: "motion/elbow-room",
      wide: true,
    },
    {
      Demo: MeltTextDemo,
      hint: "Sweep across the letters",
      name: "motion/melt-text",
      wide: true,
    },
    {
      Demo: SymbioteTextDemo,
      hint: "Hover and let it grab you",
      name: "motion/symbiote-text",
      wide: true,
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

export const ProDemoCard = ({
  item,
  fixed,
}: {
  item: ProCatalogItem;
  fixed?: boolean;
}) => {
  const [ref, seen] = useSeen();
  const Demo = PRO_DEMOS[item.name];
  return (
    <ItemCard
      item={{ ...item, pro: true }}
      className={cn(!fixed && "sm:col-span-2")}
      preview={
        <div
          ref={ref}
          className={cn(
            "@container flex min-h-80 flex-1 items-center justify-center p-6",
            fixed && FIXED_PREVIEW
          )}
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
