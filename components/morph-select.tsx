"use client";

import { CheckIcon, ChevronDownIcon } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useIsPresent,
  useReducedMotion,
} from "motion/react";
import type { Variants } from "motion/react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import { dropdownClose, dropdownOpen } from "@/audio/core";
import { useFeedback } from "@/hooks/use-feedback";
import { cn } from "@/lib/utils";

const MORPH = { bounce: 0.22, duration: 0.5, type: "spring" } as const;
const MORPH_CLOSE = { bounce: 0, duration: 0.35, type: "spring" } as const;
const GLIDE = {
  damping: 32,
  mass: 0.6,
  stiffness: 360,
  type: "spring",
} as const;
const INSTANT = { duration: 0 } as const;
const ROW = "flex h-9 w-full items-center justify-between gap-2 px-3 text-sm";
const TRIGGER_RADIUS = 10;
const PANEL_RADIUS = 12;

const LIST: Variants = {
  hidden: {},
  show: { transition: { delayChildren: 0.08, staggerChildren: 0.035 } },
};
const ITEM: Variants = {
  hidden: { filter: "blur(3px)", opacity: 0, y: -6 },
  show: { filter: "blur(0px)", opacity: 1, y: 0 },
};

interface MorphSelectContextValue {
  value: string;
  select: (value: string, instant: boolean) => void;
  active: string | undefined;
  setActive: (value: string) => void;
  glide: boolean;
  still: boolean;
  listId: string;
}

const MorphSelectContext = createContext<MorphSelectContextValue | null>(null);

const useMorphSelect = () => {
  const ctx = useContext(MorphSelectContext);
  if (!ctx) {
    throw new Error("MorphSelectItem must be used within <MorphSelect>");
  }
  return ctx;
};

const options = (list: HTMLElement | null) =>
  [...(list?.querySelectorAll<HTMLButtonElement>("[data-value]") ?? [])].filter(
    (option) => !option.disabled
  );

const PresenceGate = ({ children }: { children: React.ReactNode }) => {
  const isPresent = useIsPresent();
  return (
    <div
      inert={!isPresent}
      style={{ pointerEvents: isPresent ? "auto" : "none" }}
    >
      {children}
    </div>
  );
};

export const MorphSelect = ({
  value,
  onValueChange,
  display,
  label,
  sounds = true,
  className,
  triggerClassName,
  children,
}: {
  value: string;
  onValueChange: (value: string) => void;
  display: React.ReactNode;
  label: string;
  sounds?: boolean;
  className?: string;
  triggerClassName?: string;
  children: React.ReactNode;
}) => {
  const reduce = useReducedMotion() ?? false;
  const baseId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const restoreFocus = useRef(false);
  const [open, setOpenState] = useState(false);
  const [instant, setInstant] = useState(false);
  const [active, setActive] = useState<string>();
  const [glide, setGlide] = useState(true);
  const playOpen = useFeedback({ soundDef: dropdownOpen });
  const playClose = useFeedback({ soundDef: dropdownClose });
  const playSelect = useFeedback({ sound: "click" });
  const still = reduce || instant;

  const openPanel = (now: boolean) => {
    if (sounds) {
      playOpen();
    }
    setInstant(now);
    setActive(value);
    setGlide(!now);
    setOpenState(true);
  };

  const close = useCallback(
    (now: boolean, quiet = false) => {
      if (rootRef.current?.contains(document.activeElement)) {
        restoreFocus.current = true;
      }
      if (sounds && !quiet) {
        playClose();
      }
      setInstant(now);
      setOpenState(false);
    },
    [playClose, sounds]
  );

  const select = useCallback(
    (next: string, now: boolean) => {
      if (sounds) {
        playSelect();
      }
      close(now, true);
      if (next !== value) {
        onValueChange(next);
      }
    },
    [close, onValueChange, playSelect, sounds, value]
  );

  useEffect(() => {
    if (open || !restoreFocus.current) {
      return;
    }
    restoreFocus.current = false;
    triggerRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open || active === undefined) {
      return;
    }
    options(listRef.current)
      .find((option) => option.dataset.value === active)
      ?.focus({ preventScroll: true });
  }, [open, active]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        close(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close(true);
      }
    };
    window.addEventListener("pointerdown", onPointer, true);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer, true);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  const onListKeyDown = (event: React.KeyboardEvent) => {
    setGlide(false);
    const rows = options(listRef.current).map((o) => o.dataset.value ?? "");
    const at = Math.max(0, rows.indexOf(active ?? ""));
    const moves: Record<string, number> = {
      ArrowDown: Math.min(rows.length - 1, at + 1),
      ArrowUp: Math.max(0, at - 1),
      End: rows.length - 1,
      Home: 0,
    };
    if (event.key in moves) {
      event.preventDefault();
      setActive(rows[moves[event.key]]);
    } else if (event.key === "Tab") {
      event.preventDefault();
      close(true);
    }
  };

  const listId = `${baseId}-list`;
  const headerId = `${baseId}-header`;
  const layoutId = `${baseId}-surface`;

  const ctx = useMemo<MorphSelectContextValue>(
    () => ({ active, glide, listId, select, setActive, still, value }),
    [active, glide, listId, select, still, value]
  );

  return (
    <MorphSelectContext.Provider value={ctx}>
      <div
        ref={rootRef}
        data-slot="morph-select"
        className={cn("relative", className)}
      >
        <div
          aria-hidden="true"
          inert
          className={cn(ROW, "border-border invisible rounded-[10px] border")}
        >
          {display}
          <ChevronDownIcon className="size-4" />
        </div>

        <AnimatePresence initial={false} mode="popLayout">
          {open ? null : (
            <motion.button
              key="trigger"
              ref={triggerRef}
              layoutId={layoutId}
              type="button"
              aria-label={label}
              aria-haspopup="listbox"
              aria-expanded={false}
              aria-controls={listId}
              onClick={(event) => openPanel(event.detail === 0)}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                  event.preventDefault();
                  openPanel(true);
                }
              }}
              transition={still ? INSTANT : MORPH_CLOSE}
              style={{ borderRadius: TRIGGER_RADIUS }}
              className={cn(
                ROW,
                "border-border bg-background text-foreground hover:border-foreground/20 dark:bg-card dark:border-white/[0.08] dark:hover:border-white/15 focus-visible:ring-foreground/20 absolute inset-x-0 top-0 z-10 border transition-colors outline-none focus-visible:ring-2",
                triggerClassName
              )}
            >
              <motion.span layout="position" className="min-w-0 truncate">
                {display}
              </motion.span>
              <motion.span layout="position" className="text-muted-foreground">
                <ChevronDownIcon className="size-4" />
              </motion.span>
            </motion.button>
          )}
        </AnimatePresence>

        <AnimatePresence initial={false} mode="popLayout">
          {open ? (
            <motion.div
              key="panel"
              layoutId={layoutId}
              transition={still ? INSTANT : MORPH}
              style={{ borderRadius: PANEL_RADIUS }}
              className="border-border bg-background dark:bg-popover pointer-events-none dark:border-white/[0.08] absolute inset-x-0 top-0 z-50 overflow-hidden border shadow-[0_8px_24px_-8px_rgb(0_0_0/0.16)]"
            >
              <PresenceGate>
                <motion.button
                  type="button"
                  id={headerId}
                  layout="position"
                  aria-haspopup="listbox"
                  aria-expanded
                  aria-controls={listId}
                  onClick={(event) => close(event.detail === 0)}
                  className={cn(ROW, "outline-none")}
                >
                  <span className="text-foreground min-w-0 truncate">
                    {display}
                  </span>
                  <motion.span
                    aria-hidden="true"
                    animate={{ rotate: 180 }}
                    transition={still ? INSTANT : MORPH}
                    className="text-muted-foreground"
                  >
                    <ChevronDownIcon className="size-4" />
                  </motion.span>
                </motion.button>
                <div className="bg-border h-px dark:bg-white/[0.06]" />
                <motion.ul
                  ref={listRef}
                  id={listId}
                  role="listbox"
                  aria-label={label}
                  initial="hidden"
                  animate="show"
                  variants={still ? undefined : LIST}
                  onKeyDown={onListKeyDown}
                  onPointerMove={(event) => {
                    if (event.pointerType !== "touch") {
                      setGlide(true);
                    }
                  }}
                  className="p-1"
                >
                  {children}
                </motion.ul>
              </PresenceGate>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </MorphSelectContext.Provider>
  );
};

export const MorphSelectItem = ({
  value,
  disabled = false,
  className,
  children,
}: {
  value: string;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}) => {
  const ctx = useMorphSelect();
  const selected = ctx.value === value;
  const active = ctx.active === value;

  return (
    <motion.li
      role="none"
      variants={ctx.still ? undefined : ITEM}
      className={cn("relative", active ? "z-0" : "z-10")}
    >
      <button
        type="button"
        role="option"
        aria-selected={selected}
        disabled={disabled}
        tabIndex={active ? 0 : -1}
        data-value={value}
        onPointerMove={(event) => {
          if (event.pointerType !== "touch" && !disabled && !active) {
            ctx.setActive(value);
          }
        }}
        onClick={(event) => ctx.select(value, event.detail === 0)}
        className={cn(
          "text-foreground relative isolate flex w-full items-center justify-between gap-2 rounded-[8px] px-2 py-1 text-left text-sm outline-none select-none disabled:pointer-events-none disabled:opacity-50",
          className
        )}
      >
        {active && !disabled ? (
          <motion.span
            aria-hidden="true"
            layoutId={`${ctx.listId}-highlight`}
            transition={ctx.still || !ctx.glide ? INSTANT : GLIDE}
            className="bg-foreground/[0.07] dark:bg-white/[0.06] absolute inset-0 -z-10 rounded-[8px]"
          />
        ) : null}
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {children}
        </span>
        <CheckIcon
          aria-hidden="true"
          className={cn("size-3.5 shrink-0", !selected && "invisible")}
        />
      </button>
    </motion.li>
  );
};
