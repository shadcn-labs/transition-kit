"use client";

import {
  AnimatePresence,
  animate,
  motion,
  useDragControls,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import type { HTMLMotionProps, PanInfo } from "motion/react";
import * as React from "react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/utils";

const SPRING = { bounce: 0.12, duration: 0.5, type: "spring" } as const;
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

let scrollLocks = 0;
let locked = { overflow: "", paddingRight: "" };

const lockScroll = () => {
  if (scrollLocks === 0) {
    const { style } = document.body;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    locked = { overflow: style.overflow, paddingRight: style.paddingRight };
    style.overflow = "hidden";
    if (scrollbar > 0) {
      style.paddingRight = `${scrollbar}px`;
    }
  }
  scrollLocks += 1;
  return () => {
    scrollLocks -= 1;
    if (scrollLocks === 0) {
      document.body.style.overflow = locked.overflow;
      document.body.style.paddingRight = locked.paddingRight;
    }
  };
};

const subscribeNoop = () => () => {
  // nothing to unsubscribe: only the server and client snapshots differ
};

type SnapSheetProps = Omit<HTMLMotionProps<"div">, "title" | "children"> & {
  children?: React.ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Heights the sheet rests at, as fractions of the viewport height, smallest first. */
  snapPoints?: number[];
  /** Index into `snapPoints` the sheet opens at. */
  defaultSnapPoint?: number;
};

const SnapSheetPanel = ({
  onOpenChange,
  title,
  description,
  snapPoints = [0.45, 0.9],
  defaultSnapPoint = 0,
  className,
  children,
  ...props
}: Omit<SnapSheetProps, "open">) => {
  const reduceMotion = useReducedMotion();
  const transition = React.useMemo(
    () => (reduceMotion ? { duration: 0 } : SPRING),
    [reduceMotion]
  );
  const [viewport, setViewport] = React.useState(() => window.innerHeight);
  const height = Math.max(...snapPoints) * viewport;
  const offsets = snapPoints.map((point) => height - point * viewport);
  const [snap, setSnap] = React.useState(defaultSnapPoint);
  const [release, setRelease] = React.useState(0);
  const target = offsets[snap] ?? 0;

  const y = useMotionValue(height);
  const backdrop = useTransform(y, [height, offsets[0] ?? 0], [0, 1]);
  const controls = useDragControls();
  const sheetRef = React.useRef<HTMLDivElement>(null);
  const titleId = React.useId();
  const descriptionId = React.useId();

  React.useEffect(() => {
    const animation = animate(y, target, transition);
    return () => animation.stop();
  }, [release, target, transition, y]);

  React.useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const unlockScroll = lockScroll();
    sheetRef.current?.focus();
    const onResize = () => setViewport(window.innerHeight);
    window.addEventListener("resize", onResize);
    return () => {
      unlockScroll();
      window.removeEventListener("resize", onResize);
      previous?.focus();
    };
  }, []);

  const settle = (index: number) => {
    setSnap(index);
    setRelease((count) => count + 1);
  };

  const onDragEnd = (_: PointerEvent, info: PanInfo) => {
    const projected = y.get() + info.velocity.y * 0.2;
    const candidates = [
      ...offsets.map((offset, index) => ({ index, offset })),
      { index: -1, offset: height },
    ];
    let [nearest] = candidates;
    for (const candidate of candidates) {
      if (
        Math.abs(candidate.offset - projected) <
        Math.abs(nearest.offset - projected)
      ) {
        nearest = candidate;
      }
    }
    if (nearest.index === -1) {
      onOpenChange(false);
    } else {
      settle(nearest.index);
    }
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      onOpenChange(false);
      return;
    }
    if (event.key !== "Tab" || !sheetRef.current) {
      return;
    }
    const focusable = [
      ...sheetRef.current.querySelectorAll<HTMLElement>(FOCUSABLE),
    ];
    const [first] = focusable;
    const last = focusable.at(-1);
    if (!first || !last) {
      event.preventDefault();
      return;
    }
    if (
      event.shiftKey &&
      (document.activeElement === first ||
        document.activeElement === sheetRef.current)
    ) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <>
      <motion.div
        aria-hidden="true"
        data-slot="snap-sheet-backdrop"
        className="fixed inset-0 z-50 bg-black/40 will-change-[opacity]"
        style={{ opacity: backdrop }}
        onClick={() => onOpenChange(false)}
      />
      <motion.div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        data-slot="snap-sheet"
        className={cn(
          "bg-popover text-foreground fixed inset-x-0 bottom-0 z-50 mx-auto flex w-full max-w-md flex-col border-border/60 rounded-t-[28px] border border-b-0 shadow-[0_-8px_30px_-12px_rgb(0_0_0/0.2)] outline-none will-change-transform dark:border-white/[0.08]",
          className
        )}
        style={{ height, y }}
        exit={{ transition, y: height }}
        drag="y"
        dragListener={false}
        dragControls={controls}
        dragConstraints={{ bottom: height, top: offsets.at(-1) ?? 0 }}
        dragElastic={{ bottom: 0.4, top: 0.04 }}
        dragMomentum={false}
        onDragEnd={onDragEnd}
        onKeyDown={onKeyDown}
        {...props}
      >
        <div
          data-slot="snap-sheet-header"
          className="flex cursor-grab touch-none flex-col items-center gap-3 px-5 pt-2.5 pb-4 active:cursor-grabbing"
          onPointerDown={(event) => controls.start(event)}
        >
          <button
            type="button"
            aria-label={`Resize sheet, ${snap + 1} of ${snapPoints.length}`}
            data-slot="snap-sheet-grabber"
            className="focus-visible:ring-ring/50 group flex h-4 w-12 items-center justify-center rounded-full outline-none focus-visible:ring-[3px]"
            onClick={() => settle((snap + 1) % snapPoints.length)}
            onKeyDown={(event) => {
              const next = {
                ArrowDown: snap - 1,
                ArrowUp: snap + 1,
              }[event.key];
              if (next === undefined) {
                return;
              }
              event.preventDefault();
              if (next < 0) {
                onOpenChange(false);
              } else {
                settle(Math.min(next, snapPoints.length - 1));
              }
            }}
          >
            <span className="bg-foreground/15 group-hover:bg-foreground/25 h-1 w-9 rounded-full transition-colors" />
          </button>
          <div className="w-full">
            <h2 id={titleId} className="text-base font-semibold tracking-tight">
              {title}
            </h2>
            {description && (
              <p
                id={descriptionId}
                className="text-muted-foreground mt-0.5 text-sm"
              >
                {description}
              </p>
            )}
          </div>
        </div>
        <div
          data-slot="snap-sheet-content"
          className="flex-1 overflow-y-auto overscroll-contain px-5 pb-6"
        >
          {children}
        </div>
        <div
          aria-hidden="true"
          className="bg-popover absolute inset-x-0 top-full h-[50vh]"
        />
      </motion.div>
    </>
  );
};

const SnapSheet = ({ open, ...props }: SnapSheetProps) => {
  const mounted = React.useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );
  if (!mounted) {
    return null;
  }
  return createPortal(
    <AnimatePresence>{open && <SnapSheetPanel {...props} />}</AnimatePresence>,
    document.body
  );
};

export { SnapSheet };
export type { SnapSheetProps };
