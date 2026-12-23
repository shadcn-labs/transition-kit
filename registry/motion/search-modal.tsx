"use client";

import {
  CornerDownLeftIcon,
  SearchIcon,
  SearchXIcon,
  XIcon,
} from "lucide-react";
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  animate,
  motion,
  useIsPresent,
  useReducedMotion,
} from "motion/react";
import type { HTMLMotionProps, Variants } from "motion/react";
import * as React from "react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/utils";

const SPRING = { bounce: 0.14, duration: 0.42, type: "spring" } as const;
const ROLL = {
  animate: { filter: "blur(0px)", opacity: 1, y: 0 },
  exit: { filter: "blur(2px)", opacity: 0, y: -8 },
  initial: { filter: "blur(2px)", opacity: 0, y: 8 },
} as const;

const Roll = ({
  value,
  className,
}: {
  value: React.Key;
  className?: string;
}) => (
  <span className={cn("relative grid overflow-hidden tabular-nums", className)}>
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={value}
        {...ROLL}
        transition={SPRING}
        className="col-start-1 row-start-1 place-self-center"
      >
        {value}
      </motion.span>
    </AnimatePresence>
  </span>
);
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const ITEM = '[data-slot="search-modal-item"]:not([data-exiting])';

const PANEL: Variants = {
  hidden: { opacity: 0, scale: 0.96, y: 8 },
  visible: { opacity: 1, scale: 1, y: 0 },
};

let scrollLocks = 0;
let lockedOverflow = "";

const lockScroll = () => {
  if (scrollLocks === 0) {
    lockedOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  scrollLocks += 1;
  return () => {
    scrollLocks -= 1;
    if (scrollLocks === 0) {
      document.body.style.overflow = lockedOverflow;
    }
  };
};

const subscribeNoop = () => () => {
  // nothing to unsubscribe: only the server and client snapshots differ
};

interface HighlightStore {
  get: () => string | null;
  set: (value: string | null) => void;
  subscribe: (listener: () => void) => () => void;
}

const createHighlightStore = (): HighlightStore => {
  let current: string | null = null;
  const listeners = new Set<() => void>();
  return {
    get: () => current,
    set: (value) => {
      if (value === current) {
        return;
      }
      current = value;
      for (const listener of listeners) {
        listener();
      }
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
};

interface SearchModalContextValue {
  query: string;
  onQueryChange: (query: string) => void;
  onOpenChange: (open: boolean) => void;
  highlight: HighlightStore;
  listRef: React.RefObject<HTMLDivElement | null>;
  listId: string;
  optionId: (value: string) => string;
  label: string;
}

const SearchModalContext = React.createContext<SearchModalContextValue | null>(
  null
);

const useSearchModal = () => {
  const context = React.use(SearchModalContext);
  if (!context) {
    throw new Error("SearchModal parts must be used inside <SearchModal>");
  }
  return context;
};

const presentItems = (list: HTMLElement | null) =>
  list ? [...list.querySelectorAll<HTMLElement>(ITEM)] : [];

type SearchModalProps = Omit<HTMLMotionProps<"div">, "children"> & {
  children?: React.ReactNode;
  /** Whether the modal is shown. */
  open: boolean;
  /** Called on Escape, the close button and backdrop clicks. */
  onOpenChange: (open: boolean) => void;
  /** The search text. You own it, and the filtering. */
  query: string;
  /** Called as the user types or clears the field. */
  onQueryChange: (query: string) => void;
  /** Accessible name of the dialog and its search field. */
  label?: string;
};

const SearchModalPanel = ({
  onOpenChange,
  query,
  onQueryChange,
  label = "Search",
  className,
  children,
  ...props
}: Omit<SearchModalProps, "open">) => {
  const [highlight] = React.useState(createHighlightStore);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const baseId = React.useId();
  const listId = `${baseId}-list`;

  const context = React.useMemo<SearchModalContextValue>(
    () => ({
      highlight,
      label,
      listId,
      listRef,
      onOpenChange,
      onQueryChange,
      optionId: (value) => `${baseId}-option-${value.replaceAll(/\s+/g, "-")}`,
      query,
    }),
    [baseId, highlight, label, listId, onOpenChange, onQueryChange, query]
  );

  React.useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const unlockScroll = lockScroll();
    panelRef.current
      ?.querySelector<HTMLInputElement>('[data-slot="search-modal-input"]')
      ?.focus();
    return () => {
      unlockScroll();
      previous?.focus();
    };
  }, []);

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.nativeEvent.isComposing) {
      return;
    }
    if (event.key === "Escape") {
      event.stopPropagation();
      onOpenChange(false);
      return;
    }
    if (event.key !== "Tab" || !panelRef.current) {
      return;
    }
    const focusable = [
      ...panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE),
    ].filter((element) => element.tabIndex >= 0);
    const [first] = focusable;
    const last = focusable.at(-1);
    if (!first || !last) {
      event.preventDefault();
      return;
    }
    if (
      event.shiftKey &&
      (document.activeElement === first ||
        document.activeElement === panelRef.current)
    ) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <SearchModalContext value={context}>
      <motion.div
        aria-hidden="true"
        data-slot="search-modal-backdrop"
        className="bg-foreground/20 dark:bg-background/80 fixed inset-0 z-50"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => onOpenChange(false)}
      />
      <motion.div
        ref={panelRef}
        role="dialog"
        tabIndex={-1}
        aria-modal="true"
        aria-label={label}
        data-slot="search-modal"
        variants={PANEL}
        initial="hidden"
        animate="visible"
        exit="hidden"
        onKeyDown={onKeyDown}
        className={cn(
          "bg-popover text-popover-foreground fixed inset-x-3 top-3 z-50 mx-auto flex max-w-[36rem] origin-top flex-col overflow-hidden rounded-xl border border-border/70 bg-clip-padding p-2 shadow-2xl ring-4 ring-foreground/[0.03] outline-none sm:top-[14vh] dark:border-transparent dark:ring-secondary",
          className
        )}
        {...props}
      >
        <LayoutGroup id={baseId}>{children}</LayoutGroup>
      </motion.div>
    </SearchModalContext>
  );
};

const SearchModal = ({ open, ...props }: SearchModalProps) => {
  const mounted = React.useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );
  if (!mounted) {
    return null;
  }
  return createPortal(
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <AnimatePresence>
        {open && <SearchModalPanel {...props} />}
      </AnimatePresence>
    </MotionConfig>,
    document.body
  );
};

const Kbd = ({ className, ...props }: React.ComponentProps<"kbd">) => (
  <kbd
    className={cn(
      "text-muted-foreground inline-flex h-5 min-w-5 items-center justify-center gap-1 rounded-sm bg-foreground/5 px-1 font-sans text-xs/none font-normal shadow-[inset_0_-1px_2px] shadow-foreground/10 select-none dark:bg-foreground/10 [&_svg:not([class*='size-'])]:size-3",
      className
    )}
    {...props}
  />
);

const SearchModalButton = ({
  className,
  ...props
}: React.ComponentProps<"button">) => (
  <button
    type="button"
    data-slot="search-modal-button"
    className={cn(
      "text-muted-foreground hover:bg-background hover:text-foreground focus-visible:ring-ring/50 aria-pressed:bg-background aria-pressed:text-foreground grid size-7 place-items-center rounded-sm outline-none transition-colors focus-visible:ring-[3px] dark:hover:bg-foreground/[0.06] dark:aria-pressed:bg-foreground/[0.08] [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
      className
    )}
    {...props}
  />
);

type SearchModalInputProps = Omit<
  React.ComponentProps<"input">,
  "value" | "onChange" | "children"
> & {
  /** Extra controls placed before the close button, e.g. a filter toggle. */
  children?: React.ReactNode;
};

const SearchModalInput = ({
  className,
  children,
  placeholder = "Search...",
  onKeyDown: onKeyDownProp,
  ...props
}: SearchModalInputProps) => {
  const {
    highlight,
    label,
    listId,
    listRef,
    onOpenChange,
    onQueryChange,
    optionId,
    query,
  } = useSearchModal();
  const highlighted = React.useSyncExternalStore(
    highlight.subscribe,
    highlight.get,
    highlight.get
  );

  const move = (step: 1 | -1) => {
    const items = presentItems(listRef.current);
    if (items.length === 0) {
      return;
    }
    const index = items.findIndex((item) => item.dataset.value === highlighted);
    const next =
      items[index === -1 ? 0 : (index + step + items.length) % items.length];
    highlight.set(next.dataset.value ?? null);
    next.scrollIntoView({ block: "nearest" });
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    onKeyDownProp?.(event);
    if (event.defaultPrevented || event.nativeEvent.isComposing) {
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      move(event.key === "ArrowDown" ? 1 : -1);
    } else if (event.key === "Enter" && highlighted !== null) {
      event.preventDefault();
      presentItems(listRef.current)
        .find((item) => item.dataset.value === highlighted)
        ?.click();
    }
  };

  return (
    <div
      data-slot="search-modal-bar"
      className="border-border/70 bg-muted/40 focus-within:border-ring flex h-9 items-center transition-colors gap-2 rounded-md border pr-1 pl-2.5 dark:border-input dark:bg-input/50"
    >
      <SearchIcon
        aria-hidden="true"
        className="text-muted-foreground size-4 shrink-0 opacity-50"
      />
      <input
        type="text"
        role="combobox"
        aria-label={label}
        aria-expanded="true"
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          highlighted === null ? undefined : optionId(highlighted)
        }
        autoComplete="off"
        spellCheck={false}
        data-slot="search-modal-input"
        value={query}
        placeholder={placeholder}
        onChange={(event) => onQueryChange(event.target.value)}
        onKeyDown={onKeyDown}
        className={cn(
          "placeholder:text-muted-foreground min-w-0 flex-1 bg-transparent text-sm outline-none",
          className
        )}
        {...props}
      />
      <div className="flex shrink-0 items-center gap-1">
        <AnimatePresence initial={false}>
          {query && (
            <motion.button
              type="button"
              aria-label="Clear search"
              initial={{ opacity: 0, rotate: -90, scale: 0.5 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, rotate: 90, scale: 0.5 }}
              transition={SPRING}
              onClick={(event) => {
                onQueryChange("");
                event.currentTarget
                  .closest('[data-slot="search-modal-bar"]')
                  ?.querySelector("input")
                  ?.focus();
              }}
              className="bg-muted-foreground/15 text-muted-foreground hover:bg-muted-foreground/25 hover:text-foreground focus-visible:ring-ring/50 grid size-5 place-items-center rounded-full outline-none transition-colors focus-visible:ring-[3px]"
            >
              <XIcon className="size-3" />
            </motion.button>
          )}
        </AnimatePresence>
        {children}
        <button
          type="button"
          aria-label="Close search"
          onClick={() => onOpenChange(false)}
          className="focus-visible:ring-ring/50 flex rounded-sm outline-none focus-visible:ring-[3px]"
        >
          <Kbd className="hover:text-foreground px-1.5 transition-colors">
            Esc
          </Kbd>
        </button>
      </div>
    </div>
  );
};

type SearchModalResultsProps = Omit<HTMLMotionProps<"div">, "children"> & {
  children?: React.ReactNode;
};

const SearchModalResults = ({
  className,
  children,
  ...props
}: SearchModalResultsProps) => {
  const frameRef = React.useRef<HTMLDivElement>(null);
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  React.useLayoutEffect(() => {
    const frame = frameRef.current;
    const scroller = scrollerRef.current;
    const content = contentRef.current;
    if (!(frame && scroller && content)) {
      return;
    }
    let measured = false;
    let run = 0;
    const resize = async (height: number) => {
      run += 1;
      const current = run;
      scroller.style.overflowY = "hidden";
      await animate(
        frame,
        { height },
        { bounce: 0, duration: 0.28, type: "spring" }
      );
      if (current === run) {
        scroller.style.overflowY = "";
      }
    };
    const observer = new ResizeObserver(([entry]) => {
      const height =
        entry.borderBoxSize[0]?.blockSize ?? entry.contentRect.height;
      if (!measured || reduceMotion) {
        measured = true;
        frame.style.height = `${height}px`;
        return;
      }
      resize(height);
    });
    observer.observe(content);
    return () => observer.disconnect();
  }, [reduceMotion]);

  return (
    <motion.div
      data-slot="search-modal-results"
      className={cn("overflow-hidden", className)}
      {...props}
    >
      <div
        ref={frameRef}
        className="max-h-[min(30rem,calc(100dvh-9rem))] sm:max-h-[min(30rem,calc(86vh-8rem))]"
      >
        <motion.div
          ref={scrollerRef}
          layoutScroll
          className="h-full max-h-[inherit] overflow-x-hidden overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <div ref={contentRef} className="pt-1">
            {children}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};

interface SearchModalFilter {
  value: string;
  label: string;
  icon?: React.ReactNode;
  /** Matches in this category. 0 disables the chip unless `disabled` is set. */
  count?: number;
  disabled?: boolean;
}

type SearchModalFiltersProps = Omit<
  HTMLMotionProps<"div">,
  "onChange" | "defaultValue" | "children"
> & {
  filters: SearchModalFilter[];
  /** Value of the active filter. */
  value: string;
  onValueChange: (value: string) => void;
  /** Folds the chip row away. */
  collapsed?: boolean;
};

const SearchModalFilters = ({
  filters,
  value,
  onValueChange,
  collapsed = false,
  className,
  ...props
}: SearchModalFiltersProps) => {
  const { listId } = useSearchModal();
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const enabled = filters
    .map((filter, index) => ({ filter, index }))
    .filter(({ filter }) => !(filter.disabled ?? filter.count === 0));

  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    const position = enabled.findIndex((entry) => entry.index === index);
    const last = enabled.length - 1;
    const target = {
      ArrowLeft: position <= 0 ? last : position - 1,
      ArrowRight: position >= last ? 0 : position + 1,
      End: last,
      Home: 0,
    }[event.key];
    if (target === undefined || !enabled[target]) {
      return;
    }
    event.preventDefault();
    refs.current[enabled[target].index]?.focus();
    onValueChange(enabled[target].filter.value);
  };

  return (
    <AnimatePresence initial={false}>
      {!collapsed && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="overflow-hidden"
        >
          <motion.div
            layoutScroll
            role="tablist"
            aria-label="Filter results"
            data-slot="search-modal-filters"
            className={cn(
              "isolate mt-2 flex h-8 gap-1 overflow-x-auto [scrollbar-width:none]",
              className
            )}
            {...props}
          >
            {filters.map((filter, index) => {
              const active = filter.value === value;
              const disabled =
                !active && (filter.disabled ?? filter.count === 0);
              return (
                <button
                  key={filter.value}
                  ref={(node) => {
                    refs.current[index] = node;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={listId}
                  tabIndex={active ? 0 : -1}
                  disabled={disabled}
                  data-slot="search-modal-filter"
                  data-state={active ? "active" : "inactive"}
                  onClick={() => active || onValueChange(filter.value)}
                  onKeyDown={(event) => onKeyDown(event, index)}
                  className={cn(
                    "focus-visible:ring-ring/50 relative z-10 aria-selected:z-0 flex h-full min-w-fit shrink-0 items-center justify-center gap-1.5 rounded-md px-2.5 text-sm font-medium outline-none transition-colors duration-200 focus-visible:ring-[3px] disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
                    active
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="search-modal-filter"
                      aria-hidden="true"
                      className="bg-muted/70 border-border/50 absolute inset-0 rounded-md border dark:border-input dark:bg-input/50"
                    />
                  )}
                  {filter.icon && (
                    <span className="relative flex">{filter.icon}</span>
                  )}
                  <span className="relative">{filter.label}</span>
                  {filter.count !== undefined && filter.count > 0 && (
                    <span className="text-muted-foreground relative grid overflow-hidden text-xs font-normal tabular-nums">
                      <AnimatePresence mode="popLayout" initial={false}>
                        <motion.span
                          key={filter.count}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          className="col-start-1 row-start-1 place-self-center"
                        >
                          {filter.count}
                        </motion.span>
                      </AnimatePresence>
                    </span>
                  )}
                </button>
              );
            })}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const SearchModalList = ({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) => {
  const { highlight, listId, listRef } = useSearchModal();

  React.useEffect(() => {
    const items = presentItems(listRef.current);
    if (items.some((item) => item.dataset.value === highlight.get())) {
      return;
    }
    highlight.set(items[0]?.dataset.value ?? null);
  }, [children, highlight, listRef]);

  return (
    <div
      ref={listRef}
      id={listId}
      role="listbox"
      aria-label="Results"
      data-slot="search-modal-list"
      className={cn("relative flex flex-col", className)}
      {...props}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {children}
      </AnimatePresence>
    </div>
  );
};

type SearchModalGroupProps = Omit<HTMLMotionProps<"div">, "children"> & {
  /** Label above the group. */
  heading: React.ReactNode;
  children?: React.ReactNode;
};

const SearchModalGroup = ({
  heading,
  className,
  children,
  ...props
}: SearchModalGroupProps) => {
  const headingId = React.useId();
  return (
    <motion.div
      layout="position"
      role="group"
      aria-labelledby={headingId}
      data-slot="search-modal-group"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      className={cn("relative flex flex-col", className)}
      {...props}
    >
      <div
        id={headingId}
        data-slot="search-modal-group-heading"
        className="text-muted-foreground px-3 pt-3 pb-1 text-xs font-medium"
      >
        {heading}
      </div>
      <div className="relative flex flex-col">
        <AnimatePresence mode="popLayout" initial={false}>
          {children}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

const SearchModalHighlight = ({ text }: { text: string }) => {
  const { query } = useSearchModal();
  const needle = query.trim().toLowerCase();
  const start = needle ? text.toLowerCase().indexOf(needle) : -1;
  if (start === -1) {
    return text;
  }
  const end = start + needle.length;
  return (
    <>
      {text.slice(0, start)}
      <mark className="text-foreground bg-transparent font-semibold">
        {text.slice(start, end)}
      </mark>
      {text.slice(end)}
    </>
  );
};

type SearchModalItemProps = Omit<
  HTMLMotionProps<"div">,
  "children" | "title" | "onSelect"
> & {
  /** Unique id of the row. */
  value: string;
  /** Main text; the part matching the query is marked. */
  title: string;
  /** A 28px tile: an image or an icon. */
  media?: React.ReactNode;
  /** Shown after the title, e.g. a `SearchModalBadge`. */
  badge?: React.ReactNode;
  /** One line under the title. Pass an array to join its parts with slashes. */
  description?: React.ReactNode | React.ReactNode[];
  /** Extra buttons revealed while the row is highlighted. */
  actions?: React.ReactNode;
  /** Shown at the end of the row until it is highlighted, e.g. a time. */
  trailing?: React.ReactNode;
  /** Called on click or Enter. */
  onSelect?: () => void;
};

const SearchModalItem = ({
  value,
  title,
  media,
  badge,
  description,
  actions,
  trailing,
  onSelect,
  className,
  ...props
}: SearchModalItemProps) => {
  const { highlight, optionId } = useSearchModal();
  const isPresent = useIsPresent();
  const isHighlighted = () => highlight.get() === value;
  const active =
    React.useSyncExternalStore(
      highlight.subscribe,
      isHighlighted,
      isHighlighted
    ) && isPresent;
  const parts = Array.isArray(description) ? description : [description];

  return (
    <motion.div
      layout="position"
      id={optionId(value)}
      role="option"
      aria-selected={active}
      tabIndex={-1}
      data-slot="search-modal-item"
      data-value={value}
      data-highlighted={active || undefined}
      data-exiting={isPresent ? undefined : ""}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      onPointerEnter={() => {
        if (isPresent) {
          highlight.set(value);
        }
      }}
      onClick={() => onSelect?.()}
      onKeyDown={(event) => {
        // Enter on a nested action button must not also open the row.
        if (event.key === "Enter" && event.target === event.currentTarget) {
          onSelect?.();
        }
      }}
      className={cn(
        "focus-visible:ring-ring/50 focus-visible:ring-[3px] data-highlighted:border-border/50 data-highlighted:bg-muted/70 dark:data-highlighted:border-input dark:data-highlighted:bg-input/50 relative flex min-h-10 cursor-pointer items-center gap-2.5 rounded-md border border-transparent px-2.5 py-1.5 outline-none select-none",
        className
      )}
      {...props}
    >
      {media && (
        <span
          data-slot="search-modal-item-media"
          className="relative flex size-7 shrink-0 items-center justify-center [&_img]:size-full [&_img]:object-cover"
        >
          {media}
        </span>
      )}
      <span className="relative min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-2">
          <span className="text-foreground truncate text-sm font-medium">
            <SearchModalHighlight text={title} />
          </span>
          {badge}
        </span>
        {description !== undefined && (
          <span className="text-muted-foreground mt-0.5 flex min-w-0 items-center gap-1 text-xs">
            {parts.map((part, index) => (
              <React.Fragment key={typeof part === "string" ? part : index}>
                {index > 0 && (
                  <span aria-hidden="true" className="opacity-50">
                    /
                  </span>
                )}
                <span className="truncate">{part}</span>
              </React.Fragment>
            ))}
          </span>
        )}
      </span>
      <span className="relative grid shrink-0 items-center justify-items-end">
        <AnimatePresence initial={false} mode="popLayout">
          {active ? (
            <motion.span
              key="actions"
              initial={{ filter: "blur(2px)", opacity: 0, x: 6 }}
              animate={{ filter: "blur(0px)", opacity: 1, x: 0 }}
              exit={{ filter: "blur(2px)", opacity: 0, x: 6 }}
              transition={{ duration: 0.16 }}
              className="col-start-1 row-start-1 flex items-center gap-1"
            >
              {actions}
              <span
                aria-hidden="true"
                data-slot="search-modal-item-go"
                className="text-muted-foreground flex items-center gap-1.5 pl-1 text-xs"
              >
                Open
                <Kbd>
                  <CornerDownLeftIcon className="size-3" />
                </Kbd>
              </span>
            </motion.span>
          ) : (
            trailing && (
              <motion.span
                key="trailing"
                initial={{ filter: "blur(2px)", opacity: 0, x: -6 }}
                animate={{ filter: "blur(0px)", opacity: 1, x: 0 }}
                exit={{ filter: "blur(2px)", opacity: 0, x: -6 }}
                transition={{ duration: 0.16 }}
                className="text-muted-foreground col-start-1 row-start-1 text-xs tabular-nums"
              >
                {trailing}
              </motion.span>
            )
          )}
        </AnimatePresence>
      </span>
    </motion.div>
  );
};

const SearchModalItemAction = ({
  className,
  onClick,
  ...props
}: React.ComponentProps<"button">) => (
  <button
    type="button"
    data-slot="search-modal-item-action"
    onClick={(event) => {
      event.stopPropagation();
      onClick?.(event);
    }}
    className={cn(
      "text-muted-foreground hover:bg-background hover:text-foreground focus-visible:ring-ring/50 grid size-7 place-items-center rounded-sm outline-none transition-colors focus-visible:ring-[3px] dark:hover:bg-foreground/10 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-3.5",
      className
    )}
    {...props}
  />
);

const BADGE_TONES = {
  amber:
    "border-amber-500/15 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  danger:
    "border-destructive/15 bg-destructive/10 text-[color-mix(in_oklab,var(--color-destructive)_80%,var(--color-foreground))]",
  neutral:
    "border-border/70 bg-muted/40 text-muted-foreground dark:border-transparent dark:bg-foreground/[0.07]",
  success:
    "border-emerald-500/15 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
} as const;

const SearchModalBadge = ({
  tone = "neutral",
  className,
  ...props
}: React.ComponentProps<"span"> & { tone?: keyof typeof BADGE_TONES }) => (
  <span
    data-slot="search-modal-badge"
    className={cn(
      "inline-flex h-5 shrink-0 items-center gap-1 rounded-[5px] border px-1.5 text-[11px] font-medium",
      BADGE_TONES[tone],
      className
    )}
    {...props}
  />
);

const SearchModalFooter = ({
  count,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  /** Number of results, rolled as it changes. */
  count?: number;
}) => (
  <div
    data-slot="search-modal-footer"
    className={cn(
      "text-muted-foreground -mx-2 mt-2 -mb-2 flex h-10 items-center gap-4 border-t border-t-border/60 bg-muted/40 px-4 text-xs font-medium dark:border-t-input dark:bg-secondary",
      className
    )}
    {...props}
  >
    <span className="hidden items-center gap-1.5 sm:flex">
      <Kbd>↑</Kbd>
      <Kbd>↓</Kbd>
      Navigate
    </span>
    <span className="flex items-center gap-1.5">
      <Kbd>
        <CornerDownLeftIcon className="size-3" />
      </Kbd>
      Open
    </span>
    <span className="ml-auto flex items-center gap-1.5">
      {children}
      {count !== undefined && (
        <>
          <span role="status" className="sr-only">
            {count} {count === 1 ? "result" : "results"}
          </span>
          <span aria-hidden="true" className="flex items-center gap-1.5">
            <Roll value={count} className="text-foreground font-medium" />
            {count === 1 ? "result" : "results"}
          </span>
        </>
      )}
    </span>
  </div>
);

const SearchModalEmpty = ({
  className,
  children,
  ...props
}: Omit<HTMLMotionProps<"div">, "children"> & {
  children?: React.ReactNode;
}) => (
  <motion.div
    layout="position"
    data-slot="search-modal-empty"
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0, transition: { duration: 0.12 } }}
    className={cn(
      "text-muted-foreground flex flex-col items-center gap-3 py-12 text-center text-sm",
      className
    )}
    {...props}
  >
    <motion.span
      initial={{ rotate: -12, scale: 0.6 }}
      animate={{ rotate: 0, scale: 1 }}
      transition={{ bounce: 0.5, duration: 0.5, type: "spring" }}
      className="border-border/70 bg-muted/40 text-muted-foreground grid size-10 place-items-center rounded-md border dark:border-input dark:bg-input/50"
    >
      <SearchXIcon className="size-5" />
    </motion.span>
    <span className="flex flex-col gap-0.5">{children}</span>
  </motion.div>
);

export {
  SearchModal,
  SearchModalBadge,
  SearchModalButton,
  SearchModalEmpty,
  SearchModalFilters,
  SearchModalFooter,
  SearchModalGroup,
  SearchModalHighlight,
  SearchModalInput,
  SearchModalItem,
  SearchModalItemAction,
  SearchModalList,
  SearchModalResults,
};
export type {
  SearchModalFilter,
  SearchModalFiltersProps,
  SearchModalGroupProps,
  SearchModalInputProps,
  SearchModalItemProps,
  SearchModalProps,
};
