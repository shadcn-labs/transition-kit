"use client";

import {
  CircleCheckIcon,
  CircleXIcon,
  LoaderCircleIcon,
  XIcon,
} from "lucide-react";
import {
  AnimatePresence,
  motion,
  MotionConfig,
  useReducedMotion,
} from "motion/react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ComponentProps, Dispatch, SetStateAction } from "react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/utils";

interface Toast {
  id: number;
  message: string;
  kind: "default" | "success" | "error" | "loading";
}

interface ToasterProps extends ComponentProps<"section"> {
  position?: `${"top" | "bottom"}-${"left" | "center" | "right"}`;
}

type Listener = Dispatch<SetStateAction<Toast[]>>;
const listeners = new Set<Listener>();
// Keep only the newest pending notifications when no toaster is mounted.
const pendingLimit = 20;
let pending: Toast[] = [];
let nextId = 0;
const update = (change: (items: Toast[]) => Toast[]) => {
  if (!listeners.size && typeof window !== "undefined") {
    pending = change(pending).slice(0, pendingLimit);
    return;
  }
  for (const listener of listeners) {
    listener(change);
  }
};

const subscribe = (listener: Listener) => {
  listeners.add(listener);
  if (pending.length) {
    const queued = pending;
    pending = [];
    listener((current) => [...queued, ...current]);
  }
  return () => {
    listeners.delete(listener);
  };
};

const show = (message: string, kind: Toast["kind"]) => {
  nextId += 1;
  const item = { id: nextId, kind, message };
  update((items) => [item, ...items]);
  return item.id;
};

const dismiss = (id: number) =>
  update((items) => items.filter((item) => item.id !== id));

const toast = Object.assign((message: string) => show(message, "default"), {
  dismiss,
  error: (message: string) => show(message, "error"),
  loading: (message: string) => show(message, "loading"),
  promise: <T,>(
    task: Promise<T>,
    messages: Record<"loading" | "success" | "error", string>
  ) => {
    const id = show(messages.loading, "loading");
    const finish = (kind: "success" | "error") =>
      update((items) =>
        items.map((item) =>
          item.id === id ? { id, kind, message: messages[kind] } : item
        )
      );
    const observe = async () => {
      try {
        await task;
        finish("success");
      } catch {
        finish("error");
      }
    };
    void observe();
    return task;
  },
  success: (message: string) => show(message, "success"),
});

const icons = {
  default: null,
  error: CircleXIcon,
  loading: LoaderCircleIcon,
  success: CircleCheckIcon,
};
const spring = { damping: 34, stiffness: 420, type: "spring" } as const;

const ToastCard = ({ item, paused }: { item: Toast; paused: boolean }) => {
  const { kind, id, message } = item;
  const Icon = icons[kind];
  const remaining = useRef(4000);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (paused || kind === "loading") {
      return;
    }
    const start = performance.now();
    const timer = window.setTimeout(() => dismiss(id), remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current -= performance.now() - start;
    };
  }, [id, kind, paused]);

  return (
    <motion.div
      data-slot="toast"
      className="bg-popover text-popover-foreground flex touch-pan-y items-center gap-3 rounded-xl border py-3 pr-3 pl-4 text-sm shadow-lg"
      drag="x"
      dragSnapToOrigin
      dragMomentum={false}
      onDragEnd={(_, { offset, velocity }) => {
        if (Math.abs(offset.x) > 100 || Math.abs(velocity.x) > 600) {
          dismiss(id);
        }
      }}
    >
      <AnimatePresence mode="wait">
        {Icon && (
          <motion.span
            aria-hidden="true"
            key={kind}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={{ duration: reduced ? 0 : 0.12 }}
          >
            <Icon
              className={cn(
                "size-5",
                kind === "loading" && "motion-safe:animate-spin",
                kind === "error" && "text-destructive"
              )}
            />
          </motion.span>
        )}
      </AnimatePresence>
      <span className="min-w-0 flex-1 wrap-anywhere">{message}</span>
      <button
        type="button"
        aria-label="Dismiss notification"
        className="text-muted-foreground hover:bg-muted focus-visible:ring-ring grid size-8 shrink-0 place-items-center rounded-md focus-visible:ring-2"
        onClick={() => dismiss(id)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation();
            dismiss(id);
          }
        }}
      >
        <XIcon aria-hidden="true" className="size-4" />
      </button>
    </motion.div>
  );
};

const subscribeVisibility = (notify: () => void) => {
  document.addEventListener("visibilitychange", notify);
  return () => document.removeEventListener("visibilitychange", notify);
};

const Toaster = ({
  position = "bottom-right",
  className,
  ...props
}: ToasterProps) => {
  const [items, setItems] = useState<Toast[]>([]);
  const [hovered, setHovered] = useState(false);
  const [focusedId, setFocusedId] = useState<number | null>(null);
  const hidden = useSyncExternalStore<boolean | null>(
    subscribeVisibility,
    () => document.hidden,
    () => null
  );
  // Removing a focused button may skip blur. Only live cards can pause the stack.
  const expanded = hovered || items.some((item) => item.id === focusedId);
  const top = position.startsWith("top");

  useEffect(() => subscribe(setItems), []);

  return hidden === null
    ? null
    : createPortal(
        <MotionConfig reducedMotion="user">
          <section
            aria-label="Notifications"
            aria-live="polite"
            aria-relevant="additions text"
            data-slot="toaster"
            className={cn(
              "fixed z-50 grid w-[min(22rem,calc(100%-2rem))] gap-2",
              top ? "top-4" : "bottom-4",
              position.endsWith("left") && "left-4",
              position.endsWith("right") && "right-4",
              position.endsWith("center") && "inset-x-0 mx-auto",
              className
            )}
            {...props}
          >
            <motion.div
              className="grid gap-2 empty:hidden"
              onHoverStart={() => setHovered(true)}
              onHoverEnd={() => setHovered(false)}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                  setFocusedId(null);
                }
              }}
            >
              <AnimatePresence
                onExitComplete={() => {
                  if (!items.length) {
                    setFocusedId(null);
                    setHovered(false);
                  }
                }}
              >
                {items.map((item, index) => {
                  const depth = expanded ? 0 : Math.min(index, 3);
                  return (
                    <motion.div
                      key={item.id}
                      onFocus={() => setFocusedId(item.id)}
                      layout="position"
                      style={{
                        alignSelf: top ? "start" : "end",
                        gridArea: expanded ? undefined : "1 / 1",
                        order: top ? index : -index,
                        zIndex: items.length - index,
                      }}
                      initial={{ opacity: 0, y: top ? -16 : 16 }}
                      animate={{
                        opacity: depth < 3 ? 1 : 0,
                        scale: 1 - depth * 0.05,
                        y: depth * (top ? 12 : -12),
                      }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={spring}
                    >
                      <ToastCard item={item} paused={expanded || hidden} />
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </motion.div>
          </section>
        </MotionConfig>,
        document.body
      );
};

export { toast, Toaster };
export type { ToasterProps };
