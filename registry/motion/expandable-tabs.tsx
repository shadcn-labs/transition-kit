"use client";

import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SPRING = { bounce: 0.15, duration: 0.45, type: "spring" } as const;

interface ExpandableTab {
  value: string;
  label: string;
  icon: React.ReactNode;
}

type ExpandableTabsProps = Omit<
  React.ComponentProps<"div">,
  "defaultValue" | "onChange"
> & {
  tabs: ExpandableTab[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
};

const ExpandableTabs = ({
  tabs,
  value: valueProp,
  defaultValue,
  onValueChange,
  className,
  ...props
}: ExpandableTabsProps) => {
  const [uncontrolled, setUncontrolled] = React.useState(
    defaultValue ?? tabs[0]?.value
  );
  const value = valueProp ?? uncontrolled;
  const groupId = React.useId();
  const tabRefs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const select = (next: string) => {
    if (next === value) {
      return;
    }
    setUncontrolled(next);
    onValueChange?.(next);
  };

  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    const last = tabs.length - 1;
    const target = {
      ArrowLeft: index === 0 ? last : index - 1,
      ArrowRight: index === last ? 0 : index + 1,
      End: last,
      Home: 0,
    }[event.key];
    if (target === undefined) {
      return;
    }
    event.preventDefault();
    tabRefs.current[target]?.focus();
    select(tabs[target].value);
  };

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <LayoutGroup id={groupId}>
        <div
          role="tablist"
          aria-orientation="horizontal"
          data-slot="expandable-tabs"
          className={cn(
            "border-border/60 bg-muted/70 text-muted-foreground inline-flex h-9 items-center gap-0.5 rounded-[10px] border p-0.5 dark:border-white/[0.06] dark:bg-white/[0.04]",
            className
          )}
          {...props}
        >
          {tabs.map((tab, index) => {
            const active = tab.value === value;
            return (
              <motion.button
                key={tab.value}
                ref={(node) => {
                  tabRefs.current[index] = node;
                }}
                layout
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={tab.label}
                tabIndex={active ? 0 : -1}
                data-slot="expandable-tabs-trigger"
                data-state={active ? "active" : "inactive"}
                onClick={() => select(tab.value)}
                onKeyDown={(event) => onKeyDown(event, index)}
                style={{ borderRadius: 7 }}
                className={cn(
                  "focus-visible:ring-ring/50 relative flex h-full items-center px-2.5 text-sm font-medium outline-none transition-colors focus-visible:ring-[3px] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
                  active ? "text-foreground" : "hover:text-foreground"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="expandable-tabs-pill"
                    aria-hidden="true"
                    data-slot="expandable-tabs-pill"
                    className="bg-card absolute inset-0 shadow-[0_1px_2px_rgb(0_0_0/0.1)] dark:bg-neutral-800 dark:shadow-none"
                    style={{ borderRadius: 7 }}
                  />
                )}
                <motion.span layout="position" className="relative z-10">
                  <motion.span
                    className="block"
                    initial={false}
                    animate={
                      active
                        ? { rotate: [0, -12, 6, 0], scale: [0.8, 1.12, 1] }
                        : { rotate: 0, scale: 1 }
                    }
                    transition={{ duration: 0.45, ease: "easeOut" }}
                  >
                    {tab.icon}
                  </motion.span>
                </motion.span>
                <AnimatePresence initial={false}>
                  {active && (
                    <motion.span
                      aria-hidden="true"
                      initial={{ filter: "blur(4px)", opacity: 0, width: 0 }}
                      animate={{
                        filter: "blur(0px)",
                        opacity: 1,
                        width: "auto",
                      }}
                      exit={{ filter: "blur(4px)", opacity: 0, width: 0 }}
                      className="relative z-10 overflow-hidden whitespace-nowrap"
                    >
                      <span className="block pl-1.5">{tab.label}</span>
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })}
        </div>
      </LayoutGroup>
    </MotionConfig>
  );
};

export { ExpandableTabs };
export type { ExpandableTab, ExpandableTabsProps };
