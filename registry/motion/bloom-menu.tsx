"use client";

import { PlusIcon } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SPRING = { bounce: 0.35, duration: 0.5, type: "spring" } as const;
const STAGGER = 0.035;

interface BloomMenuItem {
  label: string;
  icon: React.ReactNode;
  onSelect?: () => void;
}

type BloomMenuProps = Omit<React.ComponentProps<"div">, "children"> & {
  items: BloomMenuItem[];
  /** Accessible name of the trigger. */
  label?: string;
  /** Distance in px from the trigger's centre to each item's centre. */
  radius?: number;
  /** Arc start in degrees: 0 points right, -90 points up. */
  startAngle?: number;
  /** Arc end in degrees. */
  endAngle?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

const BloomMenu = ({
  items,
  label = "Actions",
  radius = 84,
  startAngle = -180,
  endAngle = 0,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  className,
  ...props
}: BloomMenuProps) => {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolledOpen;
  const rootRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const itemRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = React.useId();
  const focusFirstOnOpen = React.useRef(false);

  const setOpen = React.useCallback(
    (next: boolean) => {
      setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [onOpenChange]
  );

  const close = React.useCallback(
    (restoreFocus: boolean) => {
      setOpen(false);
      if (restoreFocus) {
        triggerRef.current?.focus();
      }
    },
    [setOpen]
  );

  React.useEffect(() => {
    if (!open) {
      return;
    }
    if (focusFirstOnOpen.current) {
      focusFirstOnOpen.current = false;
      itemRefs.current[0]?.focus();
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        close(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [close, open]);

  const positions = items.map((_, index) => {
    const step =
      items.length > 1 ? (endAngle - startAngle) / (items.length - 1) : 0;
    const angle = ((startAngle + step * index) * Math.PI) / 180;
    return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
  });

  const onMenuKeyDown = (event: React.KeyboardEvent) => {
    const focused = itemRefs.current.indexOf(
      document.activeElement as HTMLButtonElement
    );
    const last = items.length - 1;
    const target = {
      ArrowDown: focused >= last ? 0 : focused + 1,
      ArrowLeft: focused <= 0 ? last : focused - 1,
      ArrowRight: focused >= last ? 0 : focused + 1,
      ArrowUp: focused <= 0 ? last : focused - 1,
      End: last,
      Home: 0,
    }[event.key];
    if (event.key === "Escape") {
      event.preventDefault();
      close(true);
    } else if (event.key === "Tab") {
      close(false);
    } else if (target !== undefined) {
      event.preventDefault();
      itemRefs.current[target]?.focus();
    }
  };

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <div
        ref={rootRef}
        data-slot="bloom-menu"
        data-state={open ? "open" : "closed"}
        className={cn("relative inline-flex size-12", className)}
        {...props}
      >
        <AnimatePresence>
          {open && (
            <div
              id={menuId}
              role="menu"
              tabIndex={-1}
              aria-label={label}
              data-slot="bloom-menu-content"
              className="absolute inset-0"
              onKeyDown={onMenuKeyDown}
            >
              {items.map((item, index) => (
                <motion.button
                  key={item.label}
                  ref={(node) => {
                    itemRefs.current[index] = node;
                  }}
                  type="button"
                  role="menuitem"
                  aria-label={item.label}
                  title={item.label}
                  data-slot="bloom-menu-item"
                  initial={{ opacity: 0, scale: 0.4, x: 0, y: 0 }}
                  animate={{
                    opacity: 1,
                    scale: 1,
                    transition: { ...SPRING, delay: index * STAGGER },
                    x: positions[index].x,
                    y: positions[index].y,
                  }}
                  exit={{
                    opacity: 0,
                    scale: 0.4,
                    transition: {
                      ...SPRING,
                      bounce: 0,
                      delay: (items.length - 1 - index) * (STAGGER / 2),
                      duration: 0.3,
                    },
                    x: 0,
                    y: 0,
                  }}
                  onClick={() => {
                    item.onSelect?.();
                    close(true);
                  }}
                  className="bg-card text-foreground/80 hover:text-foreground focus-visible:ring-ring/50 absolute inset-1.5 flex items-center justify-center rounded-full shadow-[0_1px_2px_rgb(0_0_0/0.06),0_6px_16px_-8px_rgb(0_0_0/0.2)] ring-1 ring-foreground/[0.06] outline-none focus-visible:ring-[3px] [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4"
                >
                  {item.icon}
                </motion.button>
              ))}
            </div>
          )}
        </AnimatePresence>
        <motion.button
          ref={triggerRef}
          type="button"
          aria-label={label}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          data-slot="bloom-menu-trigger"
          whileTap={{ scale: 0.92 }}
          onClick={(event) => {
            focusFirstOnOpen.current = !open && event.detail === 0;
            setOpen(!open);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape" && open) {
              event.preventDefault();
              close(true);
            } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              if (open) {
                itemRefs.current[0]?.focus();
              } else {
                focusFirstOnOpen.current = true;
                setOpen(true);
              }
            }
          }}
          className="bg-foreground text-background focus-visible:ring-ring/50 relative z-10 flex size-12 items-center justify-center rounded-full shadow-[0_1px_2px_rgb(0_0_0/0.12),0_8px_20px_-8px_rgb(0_0_0/0.35)] outline-none focus-visible:ring-[3px]"
        >
          <motion.span
            aria-hidden="true"
            animate={{ rotate: open ? 135 : 0 }}
            className="flex"
          >
            <PlusIcon className="size-4.5" />
          </motion.span>
        </motion.button>
      </div>
    </MotionConfig>
  );
};

export { BloomMenu };
export type { BloomMenuItem, BloomMenuProps };
