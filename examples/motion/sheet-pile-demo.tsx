"use client";

import { useRef } from "react";

import { SheetPile, SheetPileSheet } from "@/registry/motion/sheet-pile";

const STEPS = [
  {
    body: "We walk the plot with you twice, once in the morning and once at dusk, to see where the light goes.",
    image: "/images/templates/white-house.webp",
    title: "Walk the site",
    when: "Week 1",
  },
  {
    body: "Every plan starts by hand. You get three, all to scale, all different.",
    image: "/images/templates/drafting.webp",
    title: "Draw it by hand",
    when: "Weeks 2 to 5",
  },
  {
    body: "One team from the first beam to the last hinge, with photos sent every Friday.",
    image: "/images/templates/staircase.webp",
    title: "Build it",
    when: "Months 2 to 9",
  },
  {
    body: "We come back after a winter and a summer to fix whatever has settled.",
    image: "/images/templates/living-room.webp",
    title: "Move in",
    when: "Month 10",
  },
];

export const SheetPileDemo = () => {
  const scroller = useRef<HTMLDivElement>(null);
  return (
    <section
      ref={scroller}
      aria-label="How a project runs"
      tabIndex={0}
      className="focus-visible:ring-ring/50 bg-muted/60 relative h-[30rem] w-full overflow-y-auto rounded-xl outline-none [scrollbar-width:none] focus-visible:ring-[3px] in-data-[slot=component-preview-fullscreen]:h-dvh in-data-[slot=component-preview-fullscreen]:rounded-none"
    >
      <SheetPile
        container={scroller}
        className="[--sheet-pile-height:30rem] in-data-[slot=component-preview-fullscreen]:[--sheet-pile-height:100dvh]"
      >
        {STEPS.map((step) => (
          <SheetPileSheet
            key={step.title}
            className="grid grid-rows-[minmax(0,1fr)_auto] @2xl:grid-cols-2 @2xl:grid-rows-[minmax(0,1fr)]"
          >
            <img
              src={step.image}
              alt=""
              draggable={false}
              className="size-full min-h-0 object-cover @2xl:order-last"
            />
            <div className="flex flex-col justify-between gap-8 p-5 @2xl:p-8">
              <p className="text-muted-foreground text-sm tabular-nums">
                {step.when}
              </p>
              <div>
                <h3 className="text-2xl font-medium tracking-tight @2xl:text-4xl">
                  {step.title}
                </h3>
                <p className="text-muted-foreground mt-2 max-w-sm text-sm text-pretty">
                  {step.body}
                </p>
              </div>
            </div>
          </SheetPileSheet>
        ))}
      </SheetPile>
    </section>
  );
};
