import { Link } from "@tanstack/react-router";
import { ArrowRightIcon } from "lucide-react";
import { lazy, Suspense } from "react";
import type { ComponentType, LazyExoticComponent } from "react";

import { SectionHeading } from "@/components/landing/section-heading";
import { ROUTES } from "@/constants/routes";
import { useSeen } from "@/hooks/use-seen";
import { docsSplatForItem } from "@/lib/docs";
import { cn } from "@/lib/utils";
import { getItem } from "@/registry/items";

const AttachmentsDemo = lazy(async () => {
  const module = await import("@/examples/motion/attachments-demo");
  return { default: module.AttachmentsDemo };
});
const MorphingPopoverDemo = lazy(async () => {
  const module = await import("@/examples/motion/morphing-popover-demo");
  return { default: module.MorphingPopoverDemo };
});
const ParallaxCarouselDemo = lazy(async () => {
  const module = await import("@/examples/motion/parallax-carousel-demo");
  return { default: module.ParallaxCarouselDemo };
});
const PromptInputDemo = lazy(async () => {
  const module = await import("@/examples/motion/prompt-input-demo");
  return { default: module.PromptInputDemo };
});
const SelectDemo = lazy(async () => {
  const module = await import("@/examples/motion/select-demo");
  return { default: module.SelectDemo };
});

const TILES: {
  name: string;
  Demo: LazyExoticComponent<ComponentType>;
  wide?: boolean;
}[] = [
  { Demo: SelectDemo, name: "motion/select" },
  { Demo: MorphingPopoverDemo, name: "motion/morphing-popover" },
  { Demo: PromptInputDemo, name: "motion/prompt-input" },
  { Demo: ParallaxCarouselDemo, name: "motion/parallax-carousel" },
  { Demo: AttachmentsDemo, name: "motion/attachments", wide: true },
];

const LiveDemo = ({ Demo }: Pick<(typeof TILES)[number], "Demo">) => {
  const [ref, seen] = useSeen();
  return (
    <div
      ref={ref}
      className="@container flex min-h-80 flex-1 items-center justify-center p-6 md:p-10 lg:min-h-[28rem]"
    >
      {seen ? (
        <Suspense fallback={null}>
          <Demo />
        </Suspense>
      ) : null}
    </div>
  );
};

export const HomeGallery = () => (
  <section className="rail">
    <SectionHeading
      title="Click around. It's all live."
      description="Every tile is the real component, running live. Nothing here is a recording."
    />
    <div className="bg-border grid gap-px lg:grid-cols-2">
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
            <LiveDemo Demo={Demo} />
            <Link
              to="/docs/$"
              params={{ _splat: docsSplatForItem(name) }}
              viewTransition={{ types: ["nav-forward"] }}
              className="group hover:bg-muted/40 focus-visible:ring-ring/50 flex items-center justify-between gap-3 border-t px-4 py-3 text-sm transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-inset md:px-6"
            >
              <span className="min-w-0 truncate font-medium">
                {item?.title ?? name}
              </span>
              <ArrowRightIcon
                className="text-muted-foreground group-hover:text-foreground size-4 shrink-0 transition-[color,transform] group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </article>
        );
      })}
    </div>
    <Link
      to={ROUTES.COMPONENTS}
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
