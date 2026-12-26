"use client";

import { motion, useTransform } from "motion/react";
import type { MotionValue } from "motion/react";

import { cn } from "@/lib/utils";
import { PAPER } from "@/registry/templates/front-page/data";
import {
  HEADLINE,
  NAMEPLATE,
  Rules,
} from "@/registry/templates/front-page/type";

const STRIPS = 12;

const Face = ({ title }: { title: string }) => (
  <div className="bg-background text-foreground flex h-full w-screen flex-col gap-4 p-4 md:p-6">
    <p className={cn(NAMEPLATE, "text-center text-4xl md:text-6xl")}>
      {PAPER.name}
    </p>
    <Rules />
    <p
      className={cn(
        HEADLINE,
        "py-2 text-center text-[clamp(3rem,11vw,10rem)] whitespace-nowrap"
      )}
    >
      {title}
    </p>
    <Rules flip />
    <div className="flex-1 opacity-45 [background:linear-gradient(90deg,transparent_94%,var(--background)_94%)_0_0/20%_100%,repeating-linear-gradient(var(--foreground)_0_3px,transparent_3px_11px)]" />
  </div>
);

/** One strip of the sheet, carrying the rest of it, so the paper can bend. */
const Strip = ({
  bend,
  hinge,
  index,
  swing,
  title,
}: {
  bend: MotionValue<number>;
  hinge: "left" | "right";
  index: number;
  swing: MotionValue<number>;
  title: string;
}) => {
  const darkAt = (place: number) =>
    Math.min(Math.abs(swing.get() + bend.get() * place) / 170, 0.6).toFixed(3);
  const shade = useTransform(
    () =>
      `linear-gradient(to ${hinge === "left" ? "right" : "left"}, rgb(0 0 0 / ${darkAt(index - 0.5)}), rgb(0 0 0 / ${darkAt(index + 0.5)}))`
  );
  const fromLeft = hinge === "left" ? index : STRIPS - 1 - index;
  return (
    <motion.div
      style={{
        [hinge]: index ? "100%" : 0,
        rotateY: index ? bend : swing,
        transformOrigin: `${hinge} center`,
        width: index ? "100%" : `${100 / STRIPS}%`,
      }}
      className="absolute inset-y-0 transform-3d"
    >
      <div className="absolute inset-y-0 -right-px left-0 overflow-hidden">
        <div
          className="absolute inset-y-0"
          style={{ left: `${-fromLeft * 100}%` }}
        >
          <Face title={title} />
        </div>
        <motion.div
          style={{ backgroundImage: shade }}
          className="absolute inset-0"
        />
      </div>
      {index < STRIPS - 1 && (
        <Strip
          bend={bend}
          hinge={hinge}
          index={index + 1}
          swing={swing}
          title={title}
        />
      )}
    </motion.div>
  );
};

/**
 * A page of newsprint. From 0 to 1 it turns over from the right and covers the
 * screen, from 1 to 2 it turns away to the left.
 */
export const Leaf = ({
  title,
  turn,
}: {
  title: string;
  turn: MotionValue<number>;
}) => {
  const comeIn = useTransform(turn, [0, 1], [150, 0]);
  const comeBend = useTransform(turn, [0, 0.5, 1], [0, -8, 0]);
  const goOut = useTransform(turn, [1, 2], [0, -150]);
  const goBend = useTransform(turn, [1, 1.5, 2], [0, 8, 0]);
  const arriving = useTransform(turn, (value) =>
    value < 1 ? "visible" : "hidden"
  );
  const leaving = useTransform(turn, (value) =>
    value < 1 ? "hidden" : "visible"
  );
  const shadow = useTransform(turn, [0, 1, 2], [0, 0.55, 0]);

  return (
    <>
      <motion.div
        style={{ opacity: shadow }}
        className="absolute inset-0 bg-black"
      />
      <motion.div
        style={{ visibility: arriving }}
        className="absolute inset-0 [perspective:1800px]"
      >
        <Strip
          bend={comeBend}
          hinge="right"
          index={0}
          swing={comeIn}
          title={title}
        />
      </motion.div>
      <motion.div
        style={{ visibility: leaving }}
        className="absolute inset-0 [perspective:1800px]"
      >
        <Strip
          bend={goBend}
          hinge="left"
          index={0}
          swing={goOut}
          title={title}
        />
      </motion.div>
    </>
  );
};
