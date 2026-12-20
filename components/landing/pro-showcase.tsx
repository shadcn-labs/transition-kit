"use client";

import { useMotionValueEvent, useScroll } from "motion/react";
import { Suspense, useRef } from "react";
import type { ComponentType } from "react";

import { useSeen } from "@/hooks/use-seen";
import { PRO_DEMOS } from "@/registry/pro/__index__";

/** Pins the demo and plays it with the page's scroll, so its own scroller never traps the wheel. */
const PinnedDemo = ({ Demo }: { Demo: ComponentType }) => {
  const [seenRef, seen] = useSeen();
  const frameRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    offset: ["start 56px", "end end"],
    target: frameRef,
  });

  useMotionValueEvent(scrollYProgress, "change", (progress) => {
    const scroller = frameRef.current?.querySelector("section");
    if (scroller) {
      scroller.scrollTop =
        progress * (scroller.scrollHeight - scroller.clientHeight);
    }
  });

  return (
    <div
      ref={frameRef}
      inert
      className="relative h-[calc(300svh-var(--header-height))] border-b"
    >
      <div
        ref={seenRef}
        className="sticky top-(--header-height) h-[calc(100svh-var(--header-height))] overflow-clip [&>section]:h-full! [&>section]:rounded-none! [&>section>*]:[--domino-run-height:calc(100svh-var(--header-height))]!"
      >
        {seen && (
          <Suspense fallback={null}>
            <Demo />
          </Suspense>
        )}
      </div>
    </div>
  );
};

export const ProShowcase = () => {
  const Demo = PRO_DEMOS["motion/domino-run"];
  return Demo ? <PinnedDemo Demo={Demo} /> : null;
};
