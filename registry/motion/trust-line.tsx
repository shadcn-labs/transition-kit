"use client";

import { Check, GripHorizontal, Hand, Lock } from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SPRING = { bounce: 0.12, duration: 0.35, type: "spring" } as const;
const ROW = 40;
const GAP = 36;
const MAX_PULL = 14;

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const pull = (distance: number) => MAX_PULL * (1 - Math.exp(-distance / 60));

interface TrustLineAction {
  id: string;
  label: string;
  /** Short note on the right, such as how often it happens. */
  detail?: React.ReactNode;
  /** Always asks. The line stops above the first locked action. */
  locked?: boolean;
}

type TrustLineProps = Omit<
  React.ComponentProps<"div">,
  "defaultValue" | "onChange" | "title"
> & {
  /** Sorted from the safest to the riskiest. */
  actions: TrustLineAction[];
  title?: React.ReactNode;
  /** How many actions, from the top, the agent does without asking. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
};

const Roll = ({ value }: { value: number }) => (
  <span className="relative inline-flex overflow-hidden tabular-nums">
    <AnimatePresence initial={false} mode="popLayout">
      <motion.span
        key={value}
        initial={{ filter: "blur(3px)", opacity: 0, y: 8 }}
        animate={{ filter: "blur(0px)", opacity: 1, y: 0 }}
        exit={{ filter: "blur(3px)", opacity: 0, y: -8 }}
      >
        {value}
      </motion.span>
    </AnimatePresence>
  </span>
);

type MarkState = "alone" | "asks" | "locked";

const Mark = ({ state, rattle }: { state: MarkState; rattle: boolean }) => (
  <span
    aria-hidden="true"
    data-slot="trust-line-mark"
    className="relative size-4 shrink-0"
  >
    <AnimatePresence initial={false}>
      <motion.span
        key={state}
        className={cn(
          "absolute inset-0 flex items-center justify-center rounded-full",
          state === "alone"
            ? "bg-(--tone) text-(--tone-foreground) [&_svg]:size-2.5 [&_svg]:stroke-3"
            : "text-muted-foreground [&_svg]:size-3.5"
        )}
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{
          opacity: 1,
          rotate: rattle ? [0, -14, 11, -6, 0] : 0,
          scale: 1,
        }}
        exit={{ opacity: 0, scale: 0.5, transition: { duration: 0.12 } }}
        transition={rattle ? { duration: 0.4 } : undefined}
      >
        {state === "alone" && <Check />}
        {state === "asks" && <Hand />}
        {state === "locked" && <Lock />}
      </motion.span>
    </AnimatePresence>
  </span>
);

const STATE_LABELS: Record<MarkState, string> = {
  alone: "on its own",
  asks: "asks first",
  locked: "always asks",
};

const TrustLine = ({
  actions,
  title = "What the agent can do",
  value,
  defaultValue = 0,
  onValueChange,
  className,
  ...props
}: TrustLineProps) => {
  const count = actions.length;
  const firstLocked = actions.findIndex((action) => action.locked);
  const max = firstLocked === -1 ? count : firstLocked;

  const [internal, setInternal] = React.useState(defaultValue);
  const current = clamp(Math.round(value ?? internal), 0, max);
  const latest = React.useRef(current);
  React.useEffect(() => {
    latest.current = current;
  }, [current]);

  const [dragging, setDragging] = React.useState(false);
  const [blocked, setBlocked] = React.useState(false);
  const grab = React.useRef({ line: 0, pointer: 0 });
  const blockedTimer = React.useRef(0);
  const reducedMotion = useReducedMotion();

  const lineY = useMotionValue(current * ROW);
  const wellTop = useTransform(lineY, (y) => y + GAP / 2);

  React.useEffect(() => () => window.clearTimeout(blockedTimer.current), []);

  React.useEffect(() => {
    if (dragging) {
      return;
    }
    const target = current * ROW;
    if (reducedMotion) {
      lineY.set(target);
      return;
    }
    const controls = animate(lineY, target, SPRING);
    return () => controls.stop();
  }, [current, dragging, lineY, reducedMotion]);

  const moveTo = (next: number) => {
    const target = clamp(next, 0, max);
    if (target === latest.current) {
      return;
    }
    latest.current = target;
    if (value === undefined) {
      setInternal(target);
    }
    onValueChange?.(target);
  };

  const showBlocked = () => {
    window.clearTimeout(blockedTimer.current);
    setBlocked(true);
    blockedTimer.current = window.setTimeout(() => setBlocked(false), 450);
  };

  const drag = (clientY: number) => {
    const raw = grab.current.line + clientY - grab.current.pointer;
    const end = max * ROW;
    if (raw > end) {
      lineY.set(end + pull(raw - end));
      setBlocked(max < count && raw - end > ROW / 2);
    } else {
      lineY.set(raw < 0 ? -pull(-raw) : raw);
      setBlocked(false);
    }
    moveTo(Math.round(raw / ROW));
  };

  const stopDragging = () => {
    setDragging(false);
    setBlocked(false);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const targets: Record<string, number> = {
      ArrowDown: latest.current + 1,
      ArrowLeft: latest.current + 1,
      ArrowRight: latest.current - 1,
      ArrowUp: latest.current - 1,
      End: 0,
      Home: max,
    };
    const target = targets[event.key];
    if (target === undefined) {
      return;
    }
    event.preventDefault();
    if (target > max && max < count) {
      showBlocked();
    }
    moveTo(target);
  };

  const stateOf = (action: TrustLineAction, index: number): MarkState => {
    if (index < current) {
      return "alone";
    }
    return action.locked ? "locked" : "asks";
  };

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <div
        data-slot="trust-line"
        className={cn(
          "bg-card text-foreground w-full rounded-[14px] p-1 text-sm font-normal shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_1px_2px_-1px_rgb(0_0_0/0.08)] [--tone-foreground:var(--primary-foreground)] [--tone-text:var(--primary)] [--tone:var(--primary)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.07)]",
          className
        )}
        {...props}
      >
        <div
          data-slot="trust-line-header"
          className="flex h-9 items-center justify-between gap-3 px-2.5 text-xs"
        >
          <span className="truncate">{title}</span>
          <span className="text-muted-foreground flex shrink-0 gap-1">
            <Roll value={current} />
            <span>of {count} on its own</span>
          </span>
        </div>
        <div className="relative" style={{ height: count * ROW + GAP }}>
          <motion.div
            aria-hidden="true"
            data-slot="trust-line-well"
            className="bg-muted dark:bg-background absolute inset-x-0 bottom-0 rounded-[10px]"
            style={{ top: wellTop }}
          />
          <ul className="absolute inset-0">
            {actions.map((action, index) => {
              const state = stateOf(action, index);
              return (
                <motion.li
                  key={action.id}
                  data-slot="trust-line-action"
                  data-state={state}
                  className="absolute inset-x-0 top-0"
                  style={{ height: ROW }}
                  initial={false}
                  animate={{ y: index * ROW + (index >= current ? GAP : 0) }}
                >
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-disabled={action.locked || undefined}
                    aria-label={`${action.label}, ${STATE_LABELS[state]}`}
                    className="flex size-full items-center gap-2.5 rounded-[10px] px-2.5 text-left outline-none"
                    onClick={() => {
                      if (index >= max) {
                        showBlocked();
                        return;
                      }
                      moveTo(index < current ? index : index + 1);
                    }}
                  >
                    <Mark
                      state={state}
                      rattle={blocked && index === firstLocked}
                    />
                    <span
                      className={cn(
                        "min-w-0 flex-1 truncate transition-colors duration-200",
                        state !== "alone" && "text-muted-foreground"
                      )}
                    >
                      {action.label}
                    </span>
                    {action.detail !== undefined && (
                      <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                        {action.detail}
                      </span>
                    )}
                  </button>
                </motion.li>
              );
            })}
          </ul>
          <motion.button
            type="button"
            role="slider"
            aria-label="Actions that ask first"
            aria-orientation="vertical"
            aria-valuemin={count - max}
            aria-valuemax={count}
            aria-valuenow={count - current}
            aria-valuetext={
              current === 0
                ? "Every action asks first"
                : `${current} of ${count} on its own, up to ${actions[current - 1].label}`
            }
            data-slot="trust-line-handle"
            data-dragging={dragging || undefined}
            className="group absolute inset-x-0 top-0 z-1 flex cursor-grab touch-none items-center px-2.5 outline-none select-none active:cursor-grabbing"
            style={{ height: GAP, y: lineY }}
            onKeyDown={onKeyDown}
            onPointerDown={(event) => {
              if (event.button !== 0) {
                return;
              }
              event.currentTarget.setPointerCapture(event.pointerId);
              lineY.stop();
              grab.current = { line: lineY.get(), pointer: event.clientY };
              setDragging(true);
            }}
            onPointerMove={(event) => {
              if (dragging) {
                drag(event.clientY);
              }
            }}
            onPointerUp={stopDragging}
            onPointerCancel={stopDragging}
            onLostPointerCapture={stopDragging}
          >
            <span
              aria-hidden="true"
              className="absolute inset-x-0 h-px bg-(--tone)"
            />
            <motion.span
              className="bg-card dark:bg-popover relative flex h-6 items-center gap-1.5 rounded-md px-2 text-xs text-(--tone-text) shadow-[0_0_0_1px_var(--tone),0_1px_2px_rgb(0_0_0/0.08)] group-focus-visible:ring-4 group-focus-visible:ring-(--tone)/40"
              animate={{ scale: dragging ? 1.04 : 1 }}
            >
              <GripHorizontal className="size-3.5" />
              {current === count ? "Never asks" : "Asks first below"}
            </motion.span>
          </motion.button>
        </div>
      </div>
    </MotionConfig>
  );
};

export { TrustLine };
export type { TrustLineAction, TrustLineProps };
