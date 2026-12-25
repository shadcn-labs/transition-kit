"use client";

import { motion } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

/** Comes up out of the paper, like a print in the developer, when scrolled to. */
export const Develop = ({ children }: { children: React.ReactNode }) => (
  <motion.span
    className="block size-full"
    initial={{ filter: "brightness(2.4) contrast(0.5) grayscale(1)" }}
    whileInView={{ filter: "brightness(1) contrast(1) grayscale(0)" }}
    viewport={{ margin: "0px 0px -12% 0px", once: true }}
    transition={{ duration: 1.5, ease: "easeOut" }}
  >
    {children}
  </motion.span>
);

const CORNERS = [
  "top-0 left-0 border-t-2 border-l-2",
  "top-0 right-0 border-t-2 border-r-2",
  "bottom-0 left-0 border-b-2 border-l-2",
  "right-0 bottom-0 border-r-2 border-b-2",
];

/** Corner marks that jump to the photo under the pointer and lock on. */
export const Viewfinder = ({
  layoutId,
  exposure,
}: {
  layoutId: string;
  exposure: string;
}) => (
  <motion.span
    aria-hidden
    layoutId={layoutId}
    transition={{ bounce: 0.3, duration: 0.5, type: "spring" }}
    className="pointer-events-none absolute inset-3 z-10 text-white"
  >
    <motion.span
      className="absolute inset-0"
      initial={{ opacity: 0.4, scale: 1.05 }}
      animate={{ opacity: [0.4, 1, 0.5, 1], scale: 1 }}
      transition={{ delay: 0.12, duration: 0.45 }}
    >
      {CORNERS.map((corner) => (
        <span key={corner} className={cn("absolute size-5", corner)} />
      ))}
      <span className="absolute inset-x-0 bottom-3 text-center font-mono text-xs whitespace-pre [text-shadow:0_1px_3px_rgb(0_0_0/0.6)]">
        {exposure}
      </span>
    </motion.span>
  </motion.span>
);

/** Which photo the viewfinder is on. Spread `aim(id)` on each photo's wrapper. */
export const useAim = () => {
  const [aimed, setAimed] = React.useState<string | null>(null);
  const aim = (id: string) => ({
    onBlur: () => setAimed(null),
    onFocus: () => setAimed(id),
    onPointerEnter: (event: React.PointerEvent) => {
      if (event.pointerType === "mouse") {
        setAimed(id);
      }
    },
    onPointerLeave: () => setAimed(null),
  });
  return { aim, aimed };
};
