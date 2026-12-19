"use client";

import { BellIcon, BellOffIcon, CheckCheckIcon, XIcon } from "lucide-react";
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
  useAnimate,
  useReducedMotion,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SPRING = { bounce: 0.18, duration: 0.42, type: "spring" } as const;
const EXIT = { duration: 0.16, ease: [0.4, 0, 1, 1] } as const;
const RING = [0, 16, -13, 9, -6, 3, 0];
const COLLAPSE = { duration: 0.3, ease: [0.32, 0.72, 0, 1] } as const;
const SHOW = { filter: "blur(0px)", height: "auto", opacity: 1 };
const HIDE = { filter: "blur(3px)", height: 0, opacity: 0 };

interface NotificationItem {
  id: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  time: string;
  group?: string;
  read?: boolean;
  media?: React.ReactNode;
  preview?: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
}

type Filter = "all" | "unread";

type NotificationCenterProps = Omit<
  React.ComponentProps<"div">,
  "title" | "defaultValue"
> & {
  notifications?: NotificationItem[];
  defaultNotifications?: NotificationItem[];
  onNotificationsChange?: (notifications: NotificationItem[]) => void;
  onNotificationClick?: (notification: NotificationItem) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  title?: React.ReactNode;
  empty?: React.ReactNode;
  footer?: React.ReactNode;
  align?: "start" | "end";
  panelClassName?: string;
};

const badgeLabel = (count: number) => (count > 9 ? "9+" : String(count));

const NotificationBadge = ({ count }: { count: number }) => {
  const [previous, setPrevious] = React.useState(count);
  const [direction, setDirection] = React.useState(1);
  if (count !== previous) {
    setPrevious(count);
    setDirection(count > previous ? 1 : -1);
  }

  return (
    <AnimatePresence initial={false}>
      {count > 0 && (
        <motion.span
          key="badge"
          aria-hidden="true"
          data-slot="notification-center-badge"
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.4, transition: EXIT }}
          className="bg-primary text-primary-foreground ring-background absolute -top-1 -right-1 grid h-4 min-w-4 place-items-center overflow-hidden rounded-full px-1 text-[10px] leading-none font-semibold tabular-nums ring-2"
        >
          <AnimatePresence initial={false} mode="popLayout" custom={direction}>
            <motion.span
              key={badgeLabel(count)}
              custom={direction}
              variants={{
                enter: (dir: number) => ({ opacity: 0, y: dir * 8 }),
                exit: (dir: number) => ({ opacity: 0, y: dir * -8 }),
                idle: { opacity: 1, y: 0 },
              }}
              initial="enter"
              animate="idle"
              exit="exit"
              className="block"
            >
              {badgeLabel(count)}
            </motion.span>
          </AnimatePresence>
        </motion.span>
      )}
    </AnimatePresence>
  );
};

const groupNotifications = (items: NotificationItem[]) => {
  const groups: { label: string; items: NotificationItem[] }[] = [];
  for (const item of items) {
    const label = item.group ?? "";
    const group = groups.find((entry) => entry.label === label);
    if (group) {
      group.items.push(item);
    } else {
      groups.push({ items: [item], label });
    }
  }
  return groups;
};

const NotificationFilter = ({
  id,
  value,
  onValueChange,
}: {
  id: string;
  value: Filter;
  onValueChange: (value: Filter) => void;
}) => (
  <LayoutGroup id={id}>
    <div
      role="radiogroup"
      aria-label="Show"
      data-slot="notification-center-filter"
      className="border-border/60 bg-muted/70 isolate inline-flex h-7 items-center rounded-lg border p-0.5 dark:border-white/[0.06] dark:bg-white/[0.04]"
    >
      {(["all", "unread"] as const).map((option) => {
        const active = value === option;
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onValueChange(option)}
            className={cn(
              "focus-visible:ring-ring/50 relative z-10 aria-checked:z-0 h-full rounded-md px-2 text-xs font-medium transition-colors outline-none focus-visible:ring-[3px]",
              active
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {active && (
              <motion.span
                layoutId="filter-pill"
                aria-hidden="true"
                className="bg-card absolute inset-0 rounded-md shadow-[0_1px_2px_rgb(0_0_0/0.1)] dark:bg-neutral-800 dark:shadow-none"
              />
            )}
            <span className="relative">
              {option === "all" ? "All" : "Unread"}
            </span>
          </button>
        );
      })}
    </div>
  </LayoutGroup>
);

const NotificationEmpty = ({ children }: { children: React.ReactNode }) => (
  <motion.div
    initial={HIDE}
    animate={SHOW}
    exit={HIDE}
    transition={COLLAPSE}
    data-slot="notification-center-empty"
    className="overflow-hidden"
  >
    <div className="text-muted-foreground flex flex-col items-center gap-2.5 px-6 py-10 text-center text-xs">
      <span className="border-background bg-muted text-muted-foreground grid size-9 place-items-center rounded-[10px] border-2 shadow-[0_1px_3px_rgb(0_0_0/0.14)] dark:border-white/[0.06] dark:shadow-none">
        <BellOffIcon aria-hidden="true" className="size-4" />
      </span>
      {children}
    </div>
  </motion.div>
);

const NotificationRow = ({
  item,
  baseId,
  fresh,
  onSelect,
  onDismiss,
}: {
  item: NotificationItem;
  baseId: string;
  fresh: boolean;
  onSelect: () => void;
  onDismiss: () => void;
}) => {
  const titleId = `${baseId}-${item.id}-title`;
  const descriptionId = `${baseId}-${item.id}-description`;

  return (
    <motion.li
      data-id={item.id}
      data-slot="notification-center-item"
      data-state={item.read ? "read" : "unread"}
      initial={HIDE}
      animate={SHOW}
      exit={HIDE}
      transition={COLLAPSE}
      className="overflow-hidden"
    >
      <div className="group/item border-border/60 relative mx-2 flex gap-3 py-3 [li+li>&]:border-t dark:border-white/[0.06]">
        {fresh && (
          <motion.span
            aria-hidden="true"
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            transition={{ delay: 0.5, duration: 1.6, ease: "easeOut" }}
            className="pointer-events-none absolute -inset-x-2 inset-y-0 bg-sky-500/[0.06]"
          />
        )}
        <button
          type="button"
          data-slot="notification-center-item-button"
          aria-labelledby={titleId}
          aria-describedby={descriptionId}
          onClick={onSelect}
          className="focus-visible:ring-ring/50 absolute -inset-x-2 inset-y-0 rounded-[8px] outline-none focus-visible:ring-[3px] focus-visible:ring-inset"
        />
        {item.media && (
          <span className="pointer-events-none relative shrink-0">
            {item.media}
          </span>
        )}
        <div className="pointer-events-none relative min-w-0 flex-1 pr-5">
          <p
            id={titleId}
            className="text-muted-foreground text-[13px] leading-5"
          >
            {item.title}
            {!item.read && <span className="sr-only"> (unread)</span>}
          </p>
          {item.preview && (
            <p
              data-slot="notification-center-preview"
              className="text-foreground/90 line-clamp-2 text-[13px] leading-5"
            >
              {item.preview}
            </p>
          )}
          <p
            id={descriptionId}
            className="text-muted-foreground/80 mt-0.5 flex min-w-0 items-center gap-1.5 text-xs leading-5"
          >
            <span className="shrink-0 tabular-nums">{item.time}</span>
            {item.description && (
              <>
                <span aria-hidden="true">•</span>
                <span className="truncate">{item.description}</span>
              </>
            )}
          </p>
          {item.meta && (
            <div
              data-slot="notification-center-meta"
              className="mt-1.5 flex flex-wrap items-center gap-1"
            >
              {item.meta}
            </div>
          )}
          {item.actions && (
            <div
              data-slot="notification-center-actions"
              className="pointer-events-auto mt-2.5 flex items-center gap-2"
            >
              {item.actions}
            </div>
          )}
        </div>
        <button
          type="button"
          aria-label="Dismiss notification"
          onClick={onDismiss}
          data-slot="notification-center-dismiss"
          className="text-muted-foreground hover:text-foreground hover:bg-foreground/[0.06] focus-visible:ring-ring/50 absolute top-2.5 -right-1 grid size-6 place-items-center rounded-md opacity-0 transition-[opacity,color,background-color] outline-none group-hover/item:opacity-100 group-has-[:focus-visible]/item:opacity-100 focus-visible:opacity-100 focus-visible:ring-[3px] pointer-coarse:opacity-100"
        >
          <XIcon aria-hidden="true" className="size-3.5" />
        </button>
      </div>
    </motion.li>
  );
};

const NotificationCenter = ({
  notifications: notificationsProp,
  defaultNotifications = [],
  onNotificationsChange,
  onNotificationClick,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  title = "Notifications",
  empty = "You're all caught up",
  footer,
  align = "end",
  panelClassName,
  className,
  ...props
}: NotificationCenterProps) => {
  const reduceMotion = useReducedMotion();
  const baseId = React.useId();
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const restoreFocus = React.useRef(false);
  const [rootRef, animate] = useAnimate<HTMLDivElement>();
  const [initialIds] = React.useState(
    () => new Set((notificationsProp ?? defaultNotifications).map((n) => n.id))
  );

  const [uncontrolledItems, setUncontrolledItems] =
    React.useState(defaultNotifications);
  const items = notificationsProp ?? uncontrolledItems;
  const itemsRef = React.useRef(items);
  React.useLayoutEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolledOpen;
  const [filter, setFilter] = React.useState<Filter>("all");

  const unread = items.filter((item) => !item.read).length;
  const previousUnread = React.useRef(unread);

  React.useEffect(() => {
    if (unread > previousUnread.current && !reduceMotion && rootRef.current) {
      animate("[data-bell]", { rotate: RING }, { duration: 0.7 });
      animate(
        "[data-pulse]",
        { opacity: [0.55, 0], scale: [1, 1.75] },
        { duration: 0.9, ease: "easeOut" }
      );
    }
    previousUnread.current = unread;
  }, [unread, reduceMotion, animate, rootRef]);

  const update = (next: NotificationItem[]) => {
    itemsRef.current = next;
    setUncontrolledItems(next);
    onNotificationsChange?.(next);
  };

  const setOpen = React.useCallback(
    (next: boolean) => {
      if (next === open) {
        return;
      }
      if (!next && rootRef.current?.contains(document.activeElement)) {
        restoreFocus.current = true;
      }
      setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [open, onOpenChange, rootRef]
  );

  React.useEffect(() => {
    if (open) {
      panelRef.current?.focus({ preventScroll: true });
      return;
    }
    if (restoreFocus.current) {
      restoreFocus.current = false;
      triggerRef.current?.focus();
    }
  }, [open]);

  React.useEffect(() => {
    if (!open) {
      return;
    }
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        restoreFocus.current = true;
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointer, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen, rootRef]);

  const markRead = (id: string) => {
    if (itemsRef.current.some((item) => item.id === id && !item.read)) {
      update(
        itemsRef.current.map((item) =>
          item.id === id ? { ...item, read: true } : item
        )
      );
    }
  };

  const markAllRead = () => {
    if (itemsRef.current.some((item) => !item.read)) {
      update(itemsRef.current.map((item) => ({ ...item, read: true })));
      panelRef.current?.focus({ preventScroll: true });
    }
  };

  const dismiss = (id: string) => {
    const visibleIds = [
      ...(panelRef.current?.querySelectorAll("[data-id]") ?? []),
    ].map((node) => (node as HTMLElement).dataset.id);
    const index = visibleIds.indexOf(id);
    const neighbour = visibleIds[index + 1] ?? visibleIds[index - 1];
    update(itemsRef.current.filter((item) => item.id !== id));
    requestAnimationFrame(() => {
      const next = neighbour
        ? panelRef.current?.querySelector<HTMLElement>(
            `[data-id="${CSS.escape(neighbour)}"] [data-slot="notification-center-item-button"]`
          )
        : null;
      (next ?? panelRef.current)?.focus({ preventScroll: true });
    });
  };

  const groups = groupNotifications(
    filter === "unread" ? items.filter((item) => !item.read) : items
  );

  const panelId = `${baseId}-panel`;
  const titleId = `${baseId}-title`;

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <div
        ref={rootRef}
        data-slot="notification-center"
        data-state={open ? "open" : "closed"}
        className={cn("relative inline-flex", className)}
        {...props}
      >
        <button
          ref={triggerRef}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={panelId}
          aria-label={unread ? `${title}, ${unread} unread` : String(title)}
          data-slot="notification-center-trigger"
          onClick={() => setOpen(!open)}
          className="border-border/60 bg-card hover:bg-muted focus-visible:ring-ring/50 data-[state=open]:bg-muted relative grid size-9 place-items-center rounded-lg border shadow-[0_1px_2px_rgb(0_0_0/0.06)] transition-colors outline-none focus-visible:ring-[3px] dark:border-white/[0.08] dark:shadow-none dark:hover:bg-white/[0.06] dark:data-[state=open]:bg-white/[0.06]"
          data-state={open ? "open" : "closed"}
        >
          <span
            data-pulse=""
            aria-hidden="true"
            className="pointer-events-none absolute -inset-px rounded-lg border border-sky-500 opacity-0"
          />
          <span
            data-bell=""
            className="grid origin-[50%_10%] place-items-center"
          >
            <BellIcon aria-hidden="true" className="size-4" />
          </span>
          <NotificationBadge count={unread} />
        </button>

        <span role="status" className="sr-only">
          {unread
            ? `${unread} unread notifications`
            : "No unread notifications"}
        </span>

        <AnimatePresence>
          {open && (
            <motion.div
              ref={panelRef}
              id={panelId}
              role="dialog"
              aria-labelledby={titleId}
              tabIndex={-1}
              data-slot="notification-center-panel"
              initial={{ filter: "blur(2px)", opacity: 0, scale: 0.96, y: -6 }}
              animate={{ filter: "blur(0px)", opacity: 1, scale: 1, y: 0 }}
              exit={{
                filter: "blur(2px)",
                opacity: 0,
                scale: 0.97,
                transition: EXIT,
                y: -4,
              }}
              className={cn(
                "border-border/60 bg-[color-mix(in_oklab,var(--muted)_50%,var(--background))] text-foreground absolute top-full z-50 mt-2 flex w-[min(22rem,calc(100vw-2rem))] flex-col rounded-[16px] border p-[3px] shadow-[0_16px_40px_-16px_rgb(0_0_0/0.28)] outline-none dark:border-white/[0.06] dark:bg-card",
                align === "end"
                  ? "right-0 origin-top-right"
                  : "left-0 origin-top-left",
                panelClassName
              )}
            >
              <div
                data-slot="notification-center-header"
                className="flex items-center gap-2 py-1.5 pr-1 pl-2.5"
              >
                <p id={titleId} className="text-sm font-medium">
                  {title}
                </p>
                <span className="ml-auto flex items-center gap-1">
                  <NotificationFilter
                    id={`${baseId}-filter`}
                    value={filter}
                    onValueChange={setFilter}
                  />
                  <button
                    type="button"
                    onClick={markAllRead}
                    disabled={unread === 0}
                    aria-label="Mark all as read"
                    title="Mark all as read"
                    data-slot="notification-center-mark-all"
                    className="border-border/60 bg-card text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 grid size-7 place-items-center rounded-lg border shadow-[0_1px_2px_rgb(0_0_0/0.06)] transition-colors outline-none focus-visible:ring-[3px] disabled:opacity-50 disabled:shadow-none dark:border-white/[0.06] dark:bg-white/[0.04] dark:shadow-none"
                  >
                    <CheckCheckIcon aria-hidden="true" className="size-3.5" />
                  </button>
                </span>
              </div>

              <div
                data-slot="notification-center-list"
                className="bg-card max-h-[min(21rem,55vh)] overflow-y-auto overscroll-contain rounded-[13px] p-1 shadow-[0_1px_2px_rgb(0_0_0/0.06)] [scrollbar-width:none] dark:bg-background dark:shadow-none"
              >
                <AnimatePresence initial={false}>
                  {groups.map((group) => (
                    <motion.section
                      key={group.label || "all"}
                      aria-label={group.label || undefined}
                      initial={HIDE}
                      animate={SHOW}
                      exit={HIDE}
                      transition={COLLAPSE}
                      className="overflow-hidden"
                    >
                      {group.label && (
                        <p className="text-muted-foreground/80 px-2 pt-2 pb-1 text-[11px] font-medium">
                          {group.label}
                        </p>
                      )}
                      <ul className="flex flex-col">
                        <AnimatePresence initial={false}>
                          {group.items.map((item) => (
                            <NotificationRow
                              key={item.id}
                              item={item}
                              baseId={baseId}
                              fresh={!initialIds.has(item.id)}
                              onSelect={() => {
                                markRead(item.id);
                                onNotificationClick?.(item);
                              }}
                              onDismiss={() => dismiss(item.id)}
                            />
                          ))}
                        </AnimatePresence>
                      </ul>
                    </motion.section>
                  ))}
                  {groups.length === 0 && (
                    <NotificationEmpty key="empty">
                      {filter === "unread" && items.length > 0
                        ? "No unread notifications"
                        : empty}
                    </NotificationEmpty>
                  )}
                </AnimatePresence>
              </div>

              {footer && (
                <div
                  data-slot="notification-center-footer"
                  className="text-muted-foreground flex items-center justify-between gap-2 px-2.5 pt-2 pb-1.5 text-xs"
                >
                  {footer}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
};

export { NotificationCenter };
export type { NotificationCenterProps, NotificationItem };
