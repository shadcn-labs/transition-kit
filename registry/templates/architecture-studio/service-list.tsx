"use client";

import { PlusIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { SERVICES } from "@/registry/templates/architecture-studio/data";
import {
  EASE,
  FOCUS,
  GUTTER,
} from "@/registry/templates/architecture-studio/layout";

export const ServiceList = () => {
  const [open, setOpen] = React.useState<string | null>(SERVICES[0].id);
  const scope = React.useId();

  return (
    <section
      className={cn("bg-[#142019] py-24 text-[#e9ebe6] md:py-40", GUTTER)}
    >
      <h2 className="max-w-4xl text-[clamp(1.75rem,4.6vw,4.75rem)] leading-[1.04] font-medium tracking-[-0.045em] text-balance">
        Four ways to work with us, all starting with a walk.
      </h2>
      <ul className="mt-16 md:mt-28">
        {SERVICES.map(({ id, image, text, title }) => {
          const expanded = open === id;
          return (
            <li key={id} className="border-t border-white/15 last:border-b">
              <h3>
                <button
                  type="button"
                  id={`${scope}-${id}`}
                  aria-expanded={expanded}
                  aria-controls={`${scope}-${id}-panel`}
                  onClick={() => setOpen(expanded ? null : id)}
                  className={cn(
                    "group flex w-full cursor-pointer items-center justify-between gap-6 py-5 text-left text-3xl font-medium tracking-[-0.04em] transition-opacity focus-visible:ring-white/60 md:py-7 md:text-6xl",
                    expanded ? "opacity-100" : "opacity-45 hover:opacity-100",
                    FOCUS
                  )}
                >
                  {title}
                  <motion.span
                    initial={false}
                    animate={{ rotate: expanded ? 45 : 0 }}
                  >
                    <PlusIcon
                      aria-hidden
                      strokeWidth={1.25}
                      className="size-7 md:size-10"
                    />
                  </motion.span>
                </button>
              </h3>
              <AnimatePresence initial={false}>
                {expanded && (
                  <motion.div
                    id={`${scope}-${id}-panel`}
                    role="region"
                    aria-labelledby={`${scope}-${id}`}
                    initial={{ height: 0 }}
                    animate={{ height: "auto" }}
                    exit={{ height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="grid gap-6 pb-8 md:grid-cols-12 md:gap-8 md:pb-10">
                      <p className="max-w-sm text-base leading-snug text-pretty text-white/70 md:col-span-5 md:text-lg">
                        {text}
                      </p>
                      <motion.img
                        src={image}
                        alt=""
                        loading="lazy"
                        initial={{ clipPath: "inset(0% 100% 0% 0%)" }}
                        animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
                        transition={{ delay: 0.12, duration: 0.8, ease: EASE }}
                        className="aspect-[16/9] w-full object-cover md:col-span-7"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
    </section>
  );
};
