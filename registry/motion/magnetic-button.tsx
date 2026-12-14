"use client";

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import type { HTMLMotionProps } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SPRING = { damping: 15, mass: 0.4, stiffness: 180 };

const VARIANTS = {
  default: "bg-primary text-primary-foreground hover:bg-primary/90",
  outline: "border border-border bg-background text-foreground hover:bg-muted",
  secondary: "bg-muted text-foreground hover:bg-muted/70",
} as const;

type MagneticButtonProps = Omit<HTMLMotionProps<"button">, "children"> & {
  children?: React.ReactNode;
  variant?: keyof typeof VARIANTS;
  /** How far the button follows the pointer, as a fraction of the pointer's offset from its centre. */
  strength?: number;
  /** Distance in px beyond the button's edge at which the pull starts. */
  radius?: number;
};

const MagneticButton = ({
  className,
  children,
  variant = "default",
  strength = 0.4,
  radius = 60,
  type = "button",
  style,
  ...props
}: MagneticButtonProps) => {
  const ref = React.useRef<HTMLButtonElement>(null);
  const reduceMotion = useReducedMotion();
  const pullX = useMotionValue(0);
  const pullY = useMotionValue(0);
  const x = useSpring(pullX, SPRING);
  const y = useSpring(pullY, SPRING);
  const labelX = useTransform(x, (value) => value * 0.35);
  const labelY = useTransform(y, (value) => value * 0.35);

  React.useEffect(() => {
    if (reduceMotion) {
      return;
    }
    const release = () => {
      pullX.set(0);
      pullY.set(0);
    };
    const onPointerMove = (event: PointerEvent) => {
      const button = ref.current;
      if (!button || event.pointerType !== "mouse") {
        return;
      }
      const rect = button.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2 - x.get());
      const dy = event.clientY - (rect.top + rect.height / 2 - y.get());
      const reach = Math.max(rect.width, rect.height) / 2 + radius;
      const distance = Math.hypot(dx, dy);
      if (distance > reach) {
        release();
        return;
      }
      const falloff = Math.min(1, (reach - distance) / radius);
      pullX.set(dx * strength * falloff);
      pullY.set(dy * strength * falloff);
    };
    window.addEventListener("pointermove", onPointerMove);
    document.documentElement.addEventListener("pointerleave", release);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", release);
      window.removeEventListener("blur", release);
    };
  }, [pullX, pullY, radius, reduceMotion, strength, x, y]);

  return (
    <motion.button
      ref={ref}
      type={type}
      data-slot="magnetic-button"
      whileTap={reduceMotion ? undefined : { scale: 0.96 }}
      style={{ ...style, x, y }}
      className={cn(
        "focus-visible:ring-ring/50 inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg px-3.5 text-sm font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
        VARIANTS[variant],
        className
      )}
      {...props}
    >
      <motion.span
        data-slot="magnetic-button-label"
        className="inline-flex items-center gap-1.5"
        style={{ x: labelX, y: labelY }}
      >
        {children}
      </motion.span>
    </motion.button>
  );
};

export { MagneticButton };
export type { MagneticButtonProps };
