"use client";

import { useRef } from "react";

import {
  Nightfall,
  NightfallFade,
  NightfallLines,
  NightfallScene,
} from "@/registry/motion/nightfall";

export const NightfallDemo = () => {
  const scroller = useRef<HTMLElement>(null);

  return (
    <section
      ref={scroller}
      aria-label="Night shift"
      tabIndex={0}
      className="focus-visible:ring-ring/50 relative h-[30rem] in-data-[slot=component-preview-fullscreen]:h-dvh in-data-[slot=component-preview-fullscreen]:rounded-none w-full overflow-y-auto rounded-xl outline-none [scrollbar-width:none] focus-visible:ring-[3px]"
    >
      <Nightfall
        container={scroller}
        aria-label="Work that runs overnight"
        className="[--nightfall-height:30rem] in-data-[slot=component-preview-fullscreen]:[--nightfall-height:100dvh]"
      >
        <NightfallScene phase="before">
          <NightfallLines lines={["Close your laptop"]} />
          <NightfallFade className="text-muted-foreground mt-2 text-sm">
            The rest of the list can wait.
          </NightfallFade>
        </NightfallScene>
        <NightfallScene phase="inside">
          <NightfallLines lines={["The night shift", "just clocked in"]} />
          <NightfallFade className="mt-4 max-w-72 text-sm text-balance text-white/60">
            Your agents are sorting{" "}
            <span className="text-white tabular-nums">214 tickets</span> and
            reviewing{" "}
            <span className="text-white tabular-nums">9 pull requests</span>.
          </NightfallFade>
        </NightfallScene>
        <NightfallScene phase="after">
          <NightfallLines lines={["Good morning,", "it\u2019s all done"]} />
          <NightfallFade className="mt-5">
            <button
              type="button"
              className="bg-foreground text-background focus-visible:ring-ring/50 h-9 cursor-pointer rounded-lg px-4 text-sm font-medium outline-none transition-opacity hover:opacity-90 focus-visible:ring-[3px]"
            >
              Read the summary
            </button>
          </NightfallFade>
        </NightfallScene>
      </Nightfall>
    </section>
  );
};
