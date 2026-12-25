"use client";

import { MotionConfig, motion } from "motion/react";
import { useId, useState } from "react";
import type { KeyboardEvent } from "react";

const TABS = [
  { label: "Overview", text: "Everything at a glance, updated every minute." },
  { label: "Activity", text: "Who changed what, newest first." },
  { label: "Settings", text: "Names, members and notifications." },
];

const targetFor = (key: string, active: number) =>
  ({
    ArrowLeft: (active - 1 + TABS.length) % TABS.length,
    ArrowRight: (active + 1) % TABS.length,
    End: TABS.length - 1,
    Home: 0,
  })[key];

export const PillTabsDemo = () => {
  const id = useId();
  const [active, setActive] = useState(0);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const next = targetFor(event.key, active);
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    setActive(next);
    const tabs =
      event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    tabs[next].focus();
  };

  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ bounce: 0.15, duration: 0.4, type: "spring" }}
    >
      <div className="flex w-full max-w-xs flex-col items-center gap-5">
        <div
          role="tablist"
          aria-label="Project"
          onKeyDown={onKeyDown}
          className="bg-muted inline-flex rounded-lg p-0.5"
        >
          {TABS.map((tab, index) => (
            <button
              key={tab.label}
              type="button"
              role="tab"
              id={`${id}-tab-${index}`}
              aria-controls={`${id}-panel`}
              aria-selected={index === active}
              tabIndex={index === active ? 0 : -1}
              onClick={() => setActive(index)}
              className="text-muted-foreground aria-selected:text-foreground focus-visible:ring-ring/50 relative cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium transition-colors outline-none focus-visible:ring-[3px]"
            >
              {index === active && (
                <motion.span
                  layoutId={`${id}-pill`}
                  className="bg-background absolute inset-0 rounded-md shadow-sm"
                />
              )}
              <span className="relative">{tab.label}</span>
            </button>
          ))}
        </div>
        <p
          role="tabpanel"
          tabIndex={0}
          id={`${id}-panel`}
          aria-labelledby={`${id}-tab-${active}`}
          className="text-muted-foreground focus-visible:ring-ring/50 rounded-sm text-center text-sm outline-none focus-visible:ring-[3px]"
        >
          {TABS[active].text}
        </p>
      </div>
    </MotionConfig>
  );
};
