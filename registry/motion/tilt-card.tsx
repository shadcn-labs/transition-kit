"use client";

import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SPRING = { damping: 20, mass: 0.5, stiffness: 200 };

type TiltCardProps = React.ComponentProps<"div"> & {
  /** Largest tilt in degrees, reached at the card's edges. */
  maxTilt?: number;
  /** Show a glare that follows the pointer. */
  glare?: boolean;
  /** Scale while the pointer is over the card. */
  hoverScale?: number;
};

const TiltCard = ({
  className,
  children,
  maxTilt = 12,
  glare = true,
  hoverScale = 1.02,
  onPointerMove,
  onPointerLeave,
  onPointerEnter,
  ...props
}: TiltCardProps) => {
  const reduceMotion = useReducedMotion();
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const hovering = useMotionValue(0);
  const x = useSpring(px, SPRING);
  const y = useSpring(py, SPRING);
  const rotateX = useTransform(y, [0, 1], [maxTilt, -maxTilt]);
  const rotateY = useTransform(x, [0, 1], [-maxTilt, maxTilt]);
  const scale = useSpring(
    useTransform(hovering, [0, 1], [1, hoverScale]),
    SPRING
  );
  const glareX = useTransform(x, (value) => `${value * 100}%`);
  const glareY = useTransform(y, (value) => `${value * 100}%`);
  const glareOpacity = useSpring(hovering, SPRING);
  const glareBackground = useMotionTemplate`radial-gradient(circle at ${glareX} ${glareY}, color-mix(in oklab, var(--color-foreground) 9%, transparent), transparent 55%)`;

  const reset = () => {
    px.set(0.5);
    py.set(0.5);
    hovering.set(0);
  };

  return (
    <div
      data-slot="tilt-card"
      className={cn("[perspective:1000px]", className)}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        if (!reduceMotion && event.pointerType === "mouse") {
          hovering.set(1);
        }
      }}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        if (reduceMotion || event.pointerType !== "mouse") {
          return;
        }
        const rect = event.currentTarget.getBoundingClientRect();
        px.set((event.clientX - rect.left) / rect.width);
        py.set((event.clientY - rect.top) / rect.height);
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        reset();
      }}
      {...props}
    >
      <motion.div
        data-slot="tilt-card-surface"
        className="bg-card text-foreground relative size-full overflow-hidden rounded-2xl shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(0_0_0/0.12)] ring-1 ring-foreground/[0.06] [transform-style:preserve-3d]"
        style={reduceMotion ? undefined : { rotateX, rotateY, scale }}
      >
        {children}
        {glare && !reduceMotion && (
          <motion.div
            aria-hidden="true"
            data-slot="tilt-card-glare"
            className="pointer-events-none absolute inset-0"
            style={{ background: glareBackground, opacity: glareOpacity }}
          />
        )}
      </motion.div>
    </div>
  );
};

export { TiltCard };
export type { TiltCardProps };
