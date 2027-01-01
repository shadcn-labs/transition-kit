"use client";

import { useRef } from "react";

import { LiftDoors } from "@/registry/motion/lift-doors";

export const LiftDoorsDemo = () => {
  const scroller = useRef<HTMLDivElement>(null);
  return (
    <section
      ref={scroller}
      aria-label="The top floor"
      tabIndex={0}
      className="focus-visible:ring-ring/50 relative h-[30rem] w-full overflow-y-auto rounded-xl outline-none [scrollbar-width:none] focus-visible:ring-[3px] in-data-[slot=component-preview-fullscreen]:h-dvh in-data-[slot=component-preview-fullscreen]:rounded-none"
    >
      <LiftDoors
        container={scroller}
        from={1}
        to={14}
        className="[--lift-doors-height:30rem] in-data-[slot=component-preview-fullscreen]:[--lift-doors-height:100dvh]"
        door={
          <h3 className="text-center text-5xl leading-[0.95] font-medium tracking-tight @lg:text-7xl @4xl:text-8xl">
            Going
            <br />
            all the way up
          </h3>
        }
        scene={
          <img
            src="/images/templates/living-room.webp"
            alt="A bright top-floor living room full of plants"
            className="size-full object-cover"
          />
        }
      >
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-linear-to-t from-black/85 to-transparent p-5 pt-24 @lg:p-7">
          <div>
            <p className="text-2xl font-medium tracking-tight">
              The top floor is free
            </p>
            <p className="mt-1 text-sm text-white/75">
              Three bedrooms, from 1 March
            </p>
          </div>
          <button
            type="button"
            className="h-9 shrink-0 cursor-pointer rounded-lg bg-white px-4 text-sm font-medium text-black outline-none transition-opacity hover:opacity-90 focus-visible:ring-[3px] focus-visible:ring-white/50"
          >
            Book a visit
          </button>
        </div>
      </LiftDoors>
    </section>
  );
};
