"use client";

import { useNavigate } from "@tanstack/react-router";
import { useRef } from "react";

import { DOCS_LIBRARIES } from "@/constants/nav";
import { useFeedback } from "@/hooks/use-feedback";
import type { DocsLibrary } from "@/lib/docs";
import { cn } from "@/lib/utils";

const STEPS: Record<string, number> = {
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -1,
};

const MotionGlyph = () => (
  <span aria-hidden="true" className="library-glyph relative size-4 shrink-0">
    <svg viewBox="0 0 16 16" className="absolute inset-0 size-4" fill="none">
      <path
        d="M2 13C7 13 7 3 14 3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        className="library-glyph-curve opacity-60"
      />
    </svg>
    <span className="library-glyph-dot absolute top-0 left-0 size-[5px] rounded-full bg-current" />
  </span>
);

const ViewTransitionGlyph = () => (
  <span aria-hidden="true" className="library-glyph relative size-4 shrink-0">
    <svg viewBox="0 0 16 16" className="absolute inset-0 size-4" fill="none">
      <rect
        x="1.75"
        y="5.25"
        width="8.5"
        height="8.5"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.5"
        className="library-glyph-old opacity-60"
      />
      <rect
        x="5.75"
        y="2.25"
        width="8.5"
        height="8.5"
        rx="2"
        fill="currentColor"
        className="library-glyph-new"
      />
    </svg>
  </span>
);

const GLYPHS: Record<DocsLibrary, () => React.JSX.Element> = {
  motion: MotionGlyph,
  "view-transitions": ViewTransitionGlyph,
};

export const DocsLibrarySwitcher = ({
  library,
  onNavigate,
  className,
}: {
  library: DocsLibrary;
  onNavigate?: () => void;
  className?: string;
}) => {
  const navigate = useNavigate();
  const feedback = useFeedback({ sound: "tabSwitch" });
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const select = (next: DocsLibrary) => {
    if (next === library) {
      return;
    }
    const target = DOCS_LIBRARIES.find(({ id }) => id === next);
    if (!target) {
      return;
    }
    const to: string = target.href;
    feedback();
    onNavigate?.();
    navigate({ to, viewTransition: { types: ["nav-sidebar"] } });
  };

  const handleKeyDown = (event: React.KeyboardEvent, index: number) => {
    const step = STEPS[event.key];
    if (!step) {
      return;
    }
    event.preventDefault();
    const nextIndex =
      (index + step + DOCS_LIBRARIES.length) % DOCS_LIBRARIES.length;
    refs.current[nextIndex]?.focus();
    select(DOCS_LIBRARIES[nextIndex].id);
  };

  return (
    <div
      role="radiogroup"
      aria-label="Component library"
      data-slot="docs-library-switcher"
      className={cn(
        "bg-muted/70 ring-border/60 flex h-10 items-stretch gap-0.5 rounded-xl p-1 shadow-[inset_0_1px_2px_rgb(0_0_0/0.06)] ring-1 dark:bg-white/[0.04]",
        className
      )}
    >
      {DOCS_LIBRARIES.map(({ id, name }, index) => {
        const active = id === library;
        const Glyph = GLYPHS[id];
        return (
          <button
            key={id}
            ref={(node) => {
              refs.current[index] = node;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => select(id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn(
              "library-switch-option focus-visible:ring-brand/40 relative flex min-w-0 flex-auto items-center justify-center gap-1.5 rounded-lg px-2 text-[13px] font-medium outline-none transition-[color,background-color,scale] duration-200 ease-out focus-visible:ring-[3px] active:scale-[0.97]",
              active
                ? "text-white"
                : "text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground"
            )}
          >
            {active && (
              <span
                aria-hidden="true"
                data-library-pill=""
                className="library-pill pointer-events-none absolute inset-0 rounded-lg"
              >
                <span className="library-pill-gloss absolute top-0 left-1/2 h-2/5 w-4/5 -translate-x-1/2 rounded-t-[inherit]" />
                <span className="library-pill-inset absolute inset-0 rounded-[inherit]" />
                <span className="library-pill-shine absolute inset-0 overflow-hidden rounded-[inherit]" />
                <span className="library-pill-ripple absolute inset-0 rounded-[inherit]" />
              </span>
            )}
            {active && <Glyph />}
            <span
              className={cn(
                "relative truncate",
                active &&
                  "library-label drop-shadow-[0_1px_1px_rgb(0_0_0/0.25)]"
              )}
            >
              {name}
            </span>
          </button>
        );
      })}
    </div>
  );
};
