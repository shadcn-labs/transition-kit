import { Link } from "@tanstack/react-router";
import { ArrowRightIcon } from "lucide-react";
import { lazy, Suspense } from "react";
import type { ComponentType, LazyExoticComponent } from "react";

import { SectionHeading } from "@/components/landing/section-heading";
import { ROUTES } from "@/constants/routes";
import { useSeen } from "@/hooks/use-seen";
import { cn } from "@/lib/utils";

const Button3DDemo = lazy(async () => {
  const module = await import("@/examples/motion/button-3d-demo");
  return { default: module.Button3DDemo };
});
const ElasticSliderDemo = lazy(async () => {
  const module = await import("@/examples/motion/elastic-slider-demo");
  return { default: module.ElasticSliderDemo };
});
const ParallaxCarouselDemo = lazy(async () => {
  const module = await import("@/examples/motion/parallax-carousel-demo");
  return { default: module.ParallaxCarouselDemo };
});
const PromptInputDemo = lazy(async () => {
  const module = await import("@/examples/motion/prompt-input-demo");
  return { default: module.PromptInputDemo };
});
const TrafficGlobeDemo = lazy(async () => {
  const module = await import("@/examples/motion/traffic-globe-demo");
  return { default: module.TrafficGlobeDemo };
});

const TILES: {
  name: string;
  Demo: LazyExoticComponent<ComponentType>;
  wide?: boolean;
}[] = [
  { Demo: TrafficGlobeDemo, name: "motion/traffic-globe", wide: true },
  { Demo: PromptInputDemo, name: "motion/prompt-input" },
  { Demo: ParallaxCarouselDemo, name: "motion/parallax-carousel" },
  { Demo: ElasticSliderDemo, name: "motion/elastic-slider" },
  { Demo: Button3DDemo, name: "motion/button-3d" },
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
      {TILES.map(({ Demo, name, wide }) => (
        <article
          key={name}
          className={cn(
            "bg-background flex min-w-0 flex-col",
            wide && "lg:col-span-2"
          )}
        >
          <LiveDemo Demo={Demo} />
        </article>
      ))}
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
