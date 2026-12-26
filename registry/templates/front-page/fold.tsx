"use client";

import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import type { Story } from "@/registry/templates/front-page/data";
import { PAPER } from "@/registry/templates/front-page/data";
import {
  HEADLINE,
  NAMEPLATE,
  Rules,
} from "@/registry/templates/front-page/type";

/** A paper folded in half. It opens as you scroll, then fills the screen. */
export const Fold = ({ story }: { story: Story }) => {
  const section = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    offset: ["start start", "end end"],
    target: section,
  });
  const smooth = useSpring(scrollYProgress, { bounce: 0, duration: 0.3 });
  const progress = reduced ? scrollYProgress : smooth;
  const rotateX = useTransform(progress, [0, 0.62], [180, 0]);
  const y = useTransform(progress, [0, 0.62], ["25%", "0%"]);
  const scale = useTransform(progress, [0.66, 1], [0.86, 1]);
  const width = useTransform(progress, [0.66, 1], ["78%", "100%"]);
  const lowerShade = useTransform(progress, [0.2, 0.62], [0.65, 0]);
  const crease = useTransform(progress, [0.4, 0.62, 1], [0, 0.7, 0.2]);

  const photo = (half: "top" | "bottom") => (
    <img
      src={story.image}
      alt={half === "top" ? story.alt : ""}
      crossOrigin="anonymous"
      className={cn(
        "absolute inset-x-0 h-[200%] w-full max-w-none object-cover",
        half === "top" ? "top-0" : "bottom-0"
      )}
    />
  );

  return (
    <div ref={section} className="relative h-[260svh]">
      <div className="sticky top-0 grid h-svh place-items-center overflow-hidden bg-[#2a2825]">
        <motion.div
          style={{ scaleY: scale, width, y }}
          className="relative h-full [perspective:2200px] max-md:min-w-[92%]"
        >
          <div className="bg-background absolute inset-x-0 top-0 h-[calc(50%+0.5px)] overflow-hidden shadow-[0_20px_50px_rgb(0_0_0/0.35)]">
            {photo("top")}
          </div>
          <motion.div
            style={{ rotateX }}
            className="absolute inset-x-0 bottom-0 h-1/2 origin-top transform-3d"
          >
            <div className="bg-background absolute inset-0 overflow-hidden backface-hidden">
              {photo("bottom")}
              <motion.div
                style={{ opacity: lowerShade }}
                className="absolute inset-0 bg-black"
              />
            </div>
            <div className="bg-background absolute inset-0 flex [transform:rotateX(180deg)] flex-col gap-3 [background-image:var(--grain)] p-4 backface-hidden md:gap-4 md:p-6">
              <p className={cn(NAMEPLATE, "text-center text-3xl md:text-6xl")}>
                {PAPER.name}
              </p>
              <Rules className="shrink-0" />
              <p className="flex justify-between gap-4 text-base leading-none">
                <span>{story.client}</span>
                <span>{story.year}</span>
              </p>
              <div className="border-foreground grid min-h-0 flex-1 place-items-center border-t">
                <p
                  className={cn(
                    HEADLINE,
                    "text-center text-[clamp(2rem,5.4vw,5.5rem)]"
                  )}
                >
                  {story.headline}
                </p>
              </div>
            </div>
          </motion.div>
          <motion.div
            aria-hidden
            style={{ opacity: crease }}
            className="pointer-events-none absolute inset-x-0 top-1/2 h-10 -translate-y-1/2 bg-[linear-gradient(transparent,rgb(0_0_0/0.22)_49%,rgb(255_255_255/0.4)_51%,transparent)] [transform:translateZ(-1px)_translateY(-50%)]"
          />
        </motion.div>
      </div>
    </div>
  );
};
