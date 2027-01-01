"use client";

import { ArrowUpRightIcon } from "lucide-react";
import {
  animate,
  MotionConfig,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const UNFOLD = { damping: 17, stiffness: 120, type: "spring" } as const;
const FOLD = { duration: 0.34, ease: [0.5, 0, 0.75, 0.2] } as const;
const STRIP = 56;
const STAGGER = 0.42;
const ICON_POINTS = [2, 6, 10, 14, 18] as const;

const clamp = (value: number, low = 0, high = 1) =>
  Math.min(high, Math.max(low, value));

interface ConcertinaMenuItem {
  label: string;
  href: string;
  /** Muted text at the end of the strip. */
  note?: string;
  current?: boolean;
}

const foldAngle = (open: number, pair: number, pairs: number) => {
  const delay = pairs > 1 ? (pair / (pairs - 1)) * STAGGER : 0;
  const share = (open - delay) / (1 - STAGGER);
  const eased = clamp(share) - Math.max(open - 1, 0) * 1.6;
  return (1 - eased) * 90;
};

const placeStrips = (nodes: (HTMLElement | null)[], open: number) => {
  const strips = nodes.filter((node): node is HTMLElement => node !== null);
  const pairs = Math.ceil(strips.length / 2);
  let top = 0;
  for (const [slot, strip] of strips.entries()) {
    const angle = foldAngle(open, Math.floor(slot / 2), pairs);
    const height = STRIP * Math.cos((angle * Math.PI) / 180);
    const down = slot % 2 === 0;
    strip.style.transformOrigin = down ? "50% 0" : "50% 100%";
    strip.style.transform = `translateY(${(down ? top : top + height - STRIP).toFixed(2)}px) rotateX(${(down ? -angle : angle).toFixed(2)}deg)`;
    strip.style.visibility = angle > 88.5 ? "hidden" : "visible";
    strip.style.setProperty(
      "--shade",
      clamp(Math.sin((angle * Math.PI) / 180) * (down ? 0.55 : 0.2)).toFixed(3)
    );
    top += height;
  }
  return top;
};

type ConcertinaMenuProps = Omit<React.ComponentProps<"nav">, "children"> & {
  items: ConcertinaMenuItem[];
  /** Shown at the start of the bar, such as a logo. */
  brand?: React.ReactNode;
  /** Replaces the last strip's plain edge, such as a call to action. */
  footer?: React.ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

const ConcertinaMenu = ({
  items,
  brand,
  footer,
  open: controlled,
  defaultOpen = false,
  onOpenChange,
  className,
  "aria-label": ariaLabel = "Main",
  onKeyDown,
  onBlur,
  ref,
  ...props
}: ConcertinaMenuProps) => {
  const still = useReducedMotion() ?? false;
  const id = React.useId();
  const [own, setOwn] = React.useState(defaultOpen);
  const open = controlled ?? own;
  const progress = useMotionValue(open ? 1 : 0);
  const rootRef = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => rootRef.current as HTMLElement, []);
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  const shadowRef = React.useRef<HTMLDivElement>(null);
  const iconRef = React.useRef<SVGPolylineElement>(null);
  const strips = React.useRef<(HTMLLIElement | null)[]>([]);

  const place = React.useCallback(() => {
    const at = progress.get();
    const height = placeStrips(strips.current, at);
    const { current: shadow } = shadowRef;
    if (shadow) {
      shadow.style.height = `${height.toFixed(1)}px`;
      shadow.style.opacity = String(clamp(at * 3));
    }
    const rise = 5.5 * (1 - clamp(at));
    iconRef.current?.setAttribute(
      "points",
      ICON_POINTS.map(
        (x, slot) => `${x},${(10 + (slot % 2 === 0 ? rise : -rise)).toFixed(2)}`
      ).join(" ")
    );
  }, [progress]);

  useMotionValueEvent(progress, "change", place);
  React.useLayoutEffect(place, [footer, items, place]);

  React.useEffect(() => {
    const to = open ? 1 : 0;
    if (still) {
      progress.jump(to);
      place();
      return;
    }
    if (progress.get() !== to) {
      const controls = animate(progress, to, open ? UNFOLD : FOLD);
      return () => controls.stop();
    }
  }, [open, place, progress, still]);

  const change = React.useCallback(
    (next: boolean) => {
      setOwn(next);
      onOpenChange?.(next);
    },
    [onOpenChange]
  );

  React.useEffect(() => {
    if (!open) {
      return;
    }
    const close = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        change(false);
      }
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [change, open]);

  const stripClass =
    "bg-card dark:bg-popover absolute inset-x-0 top-0 h-14 backface-hidden";
  const shade = (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-0 bg-black opacity-[var(--shade,0)]"
    />
  );

  return (
    <MotionConfig reducedMotion="user">
      <nav
        ref={rootRef}
        aria-label={ariaLabel}
        data-slot="concertina-menu"
        {...props}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.key === "Escape" && open) {
            event.stopPropagation();
            change(false);
            buttonRef.current?.focus();
          }
        }}
        onBlur={(event) => {
          onBlur?.(event);
          const { relatedTarget } = event;
          if (
            open &&
            relatedTarget &&
            !event.currentTarget.contains(relatedTarget)
          ) {
            change(false);
          }
        }}
        className={cn("relative z-10 w-full max-w-sm", className)}
      >
        <div
          data-slot="concertina-menu-bar"
          className="bg-card dark:bg-popover border-border/60 relative z-10 flex h-14 items-center justify-between rounded-t-xl rounded-b-[3px] border pr-2 pl-4 shadow-[0_1px_2px_rgb(0_0_0/0.06)] dark:border-white/[0.08]"
        >
          <div className="min-w-0 truncate text-sm font-medium">{brand}</div>
          <button
            ref={buttonRef}
            type="button"
            aria-expanded={open}
            aria-controls={`${id}-links`}
            data-slot="concertina-menu-trigger"
            onClick={() => change(!open)}
            className="hover:bg-muted focus-visible:ring-ring/50 flex h-10 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-[3px]"
          >
            Menu
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5">
              <polyline
                ref={iconRef}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                points="2,15.5 6,4.5 10,15.5 14,4.5 18,15.5"
              />
            </svg>
          </button>
        </div>
        <div
          inert={!open}
          className="absolute inset-x-0 top-[calc(100%+1px)] h-0 [perspective-origin:50%_120px] [perspective:900px]"
        >
          <div
            ref={shadowRef}
            aria-hidden
            className="absolute inset-x-1 top-0 rounded-b-xl shadow-[0_24px_48px_-16px_rgb(0_0_0/0.35)]"
            style={{ height: 0, opacity: 0 }}
          />
          <ul id={`${id}-links`} data-slot="concertina-menu-links">
            {items.map((item, slot) => (
              <li
                key={item.href + item.label}
                ref={(node) => {
                  strips.current[slot] = node;
                }}
                data-slot="concertina-menu-strip"
                style={{ visibility: defaultOpen ? undefined : "hidden" }}
                className={cn(
                  stripClass,
                  "border-border/60 border-x border-t border-t-black/[0.05] dark:border-white/[0.08]",
                  !footer &&
                    slot === items.length - 1 &&
                    "rounded-b-xl border-b"
                )}
              >
                <a
                  href={item.href}
                  aria-current={item.current ? "page" : undefined}
                  onClick={() => change(false)}
                  className="group/link hover:bg-muted/60 focus-visible:ring-ring/50 flex h-full items-center gap-3 rounded-[inherit] px-4 transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-inset dark:hover:bg-white/[0.06]"
                >
                  <span className="flex-1 truncate text-lg font-medium tracking-tight">
                    {item.label}
                  </span>
                  {item.note ? (
                    <span className="text-muted-foreground text-sm tabular-nums">
                      {item.note}
                    </span>
                  ) : null}
                  <ArrowUpRightIcon
                    aria-hidden
                    className="text-muted-foreground size-4 transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 motion-reduce:transition-none"
                  />
                </a>
                {shade}
              </li>
            ))}
            {footer ? (
              <li
                ref={(node) => {
                  strips.current[items.length] = node;
                }}
                data-slot="concertina-menu-footer"
                onClick={(event) => {
                  if ((event.target as Element).closest("a")) {
                    change(false);
                  }
                }}
                style={{ visibility: defaultOpen ? undefined : "hidden" }}
                className={cn(
                  stripClass,
                  "border-border/60 flex items-center rounded-b-xl border px-4 dark:border-white/[0.08]"
                )}
              >
                <div className="flex w-full items-center justify-between gap-3 text-sm">
                  {footer}
                </div>
                {shade}
              </li>
            ) : null}
          </ul>
        </div>
      </nav>
    </MotionConfig>
  );
};

export { ConcertinaMenu };
export type { ConcertinaMenuItem, ConcertinaMenuProps };
