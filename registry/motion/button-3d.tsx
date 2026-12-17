"use client";

import { MotionConfig, motion } from "motion/react";
import type { HTMLMotionProps, Variants } from "motion/react";
import { Slot } from "radix-ui";
import * as React from "react";

import { cn } from "@/lib/utils";

const COLORS = {
  amber: { from: "#fbbf24", glow: "217 119 6", to: "#d97706" },
  blue: { from: "#60a5fa", glow: "37 99 235", to: "#2563eb" },
  green: { from: "#4ade80", glow: "22 163 74", to: "#16a34a" },
  neutral: { from: "#52525b", glow: "9 9 11", to: "#18181b" },
  pink: { from: "#f06292", glow: "236 64 122", to: "#ec407a" },
  violet: { from: "#a78bfa", glow: "124 58 237", to: "#7c3aed" },
} as const;

const SIZES = {
  default: "h-9 gap-2 rounded-lg px-4 text-sm [&_svg]:size-4",
  lg: "h-11 gap-2.5 rounded-xl px-6 text-base [&_svg]:size-5",
  sm: "h-8 gap-1.5 rounded-md px-3 text-xs [&_svg]:size-3.5",
} as const;

const PRESS = { bounce: 0.4, duration: 0.35, type: "spring" } as const;

const SHINE: Variants = {
  hover: {
    transition: { duration: 0.7, ease: [0.4, 0, 0.2, 1] },
    x: "260%",
  },
  rest: { transition: { duration: 0 }, x: "-120%" },
};

const MotionSlot = motion.create(Slot.Root);

const CONTENT =
  "relative z-30 inline-flex items-center gap-[inherit] drop-shadow-[0_1px_1px_rgb(0_0_0/0.2)]";

const raise = (children: React.ReactNode, asChild: boolean) => {
  if (!asChild) {
    return <span className={CONTENT}>{children}</span>;
  }
  if (!React.isValidElement<{ children?: React.ReactNode }>(children)) {
    return children;
  }
  return React.cloneElement(
    children,
    undefined,
    <span className={CONTENT}>{children.props.children}</span>
  );
};

type Button3DColor = keyof typeof COLORS;

type Button3DProps = Omit<HTMLMotionProps<"button">, "color" | "children"> & {
  children?: React.ReactNode;
  color?: Button3DColor;
  size?: keyof typeof SIZES;
  /** Renders the child element, such as a link, as the button. */
  asChild?: boolean;
};

const Button3D = ({
  color = "pink",
  size = "default",
  asChild = false,
  className,
  style,
  children,
  ...props
}: Button3DProps) => {
  const tone = COLORS[color];
  const Comp = asChild ? MotionSlot : motion.button;
  return (
    <MotionConfig reducedMotion="user">
      <Comp
        data-slot="button-3d"
        data-color={color}
        initial="rest"
        animate="rest"
        whileHover="hover"
        whileTap={{ scale: 0.97, y: 1 }}
        variants={{ hover: { y: -1 }, rest: { y: 0 } }}
        transition={PRESS}
        className={cn(
          "group/button-3d focus-visible:ring-ring/50 relative inline-flex shrink-0 cursor-pointer items-center justify-center overflow-hidden font-medium tracking-wide whitespace-nowrap text-white outline-none select-none [background:linear-gradient(to_top,var(--b3d-from),var(--b3d-to))] shadow-[0_2px_8px_0_rgb(var(--b3d-glow)/0.35),0_1.5px_0_0_rgb(255_255_255/0.25)_inset,0_-2px_8px_0_rgb(var(--b3d-glow)/0.5)_inset,0_0_0_1px_rgb(0_0_0/0.08)] transition-[filter,box-shadow] duration-200 hover:brightness-110 focus-visible:ring-[3px] active:shadow-[0_1px_3px_0_rgb(var(--b3d-glow)/0.3),0_1px_0_0_rgb(255_255_255/0.2)_inset,0_-1px_6px_0_rgb(var(--b3d-glow)/0.55)_inset,0_0_0_1px_rgb(0_0_0/0.1)] disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0",
          SIZES[size],
          className
        )}
        style={
          {
            "--b3d-from": tone.from,
            "--b3d-glow": tone.glow,
            "--b3d-to": tone.to,
            ...style,
          } as React.CSSProperties
        }
        {...(!asChild && { type: "button" as const })}
        {...props}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 z-20 h-2/5 w-4/5 -translate-x-1/2 rounded-t-[inherit] bg-linear-to-b from-white/40 via-white/0 to-transparent blur-[0.5px]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 rounded-[inherit] shadow-[0_0_0_1px_rgb(255_255_255/0.15)_inset,0_1.5px_0_0_rgb(255_255_255/0.2)_inset,0_-2px_4px_0_rgb(var(--b3d-glow)/0.2)_inset]"
        />
        <motion.span
          aria-hidden="true"
          variants={SHINE}
          className="pointer-events-none absolute inset-y-0 left-0 z-20 w-1/3 -skew-x-12 bg-linear-to-r from-transparent via-white/35 to-transparent"
        />
        <Slot.Slottable>{raise(children, asChild)}</Slot.Slottable>
      </Comp>
    </MotionConfig>
  );
};

export { Button3D };
export type { Button3DColor, Button3DProps };
