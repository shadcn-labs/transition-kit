"use client";

import { LayoutGridIcon, ListIcon, SearchIcon, XIcon } from "lucide-react";
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
} from "motion/react";
import * as React from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const GLIDE = { bounce: 0.15, duration: 0.45, type: "spring" } as const;

/** The filter value that shows every item. */
const FILTER_ALL = "all";

type FilterGridLayout = "grid" | "list";

const LAYOUTS: FilterGridLayout[] = ["grid", "list"];

interface FilterGridItem {
  id: string | number;
  tags: readonly string[];
}

type FilterGridMatch<T extends FilterGridItem> = (
  item: T,
  query: string
) => boolean;

/** Rolls to its new value, blurring through the change. */
const Roll = ({ value }: { value: number }) => (
  <span className="relative inline-grid overflow-hidden tabular-nums">
    <AnimatePresence initial={false}>
      <motion.span
        key={value}
        initial={{ filter: "blur(2px)", opacity: 0, y: "60%" }}
        animate={{ filter: "blur(0px)", opacity: 1, y: "0%" }}
        exit={{ filter: "blur(2px)", opacity: 0, y: "-60%" }}
        className="col-start-1 row-start-1 place-self-center"
      >
        {value}
      </motion.span>
    </AnimatePresence>
  </span>
);

interface FilterGridContextValue {
  filter: string;
  query: string;
  layout: FilterGridLayout;
  visible: FilterGridItem[];
  total: number;
  /** How many items a filter would show with the current search. */
  countFor: (filter: string) => number;
  setFilter: (filter: string) => void;
  setQuery: (query: string) => void;
  setLayout: (layout: FilterGridLayout) => void;
}

const FilterGridContext = React.createContext<FilterGridContextValue | null>(
  null
);

const useFilterGrid = () => {
  const context = React.useContext(FilterGridContext);
  if (!context) {
    throw new Error("FilterGrid parts must be used within <FilterGrid>.");
  }
  return context;
};

/** Every whitespace-separated term must appear in a string field or a tag. */
const defaultMatch = (item: FilterGridItem, query: string) => {
  const haystack = [
    ...Object.values(item).filter((v): v is string => typeof v === "string"),
    ...item.tags,
  ]
    .join(" ")
    .toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((term) => haystack.includes(term));
};

const FilterGrid = <T extends FilterGridItem>({
  items,
  filter: filterProp,
  defaultFilter = FILTER_ALL,
  onFilterChange,
  query: queryProp,
  defaultQuery = "",
  onQueryChange,
  layout: layoutProp,
  defaultLayout = "grid",
  onLayoutChange,
  match = defaultMatch,
  status = (shown, total) => `Showing ${shown} of ${total}`,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  items: readonly T[];
  filter?: string;
  defaultFilter?: string;
  onFilterChange?: (filter: string) => void;
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  layout?: FilterGridLayout;
  defaultLayout?: FilterGridLayout;
  onLayoutChange?: (layout: FilterGridLayout) => void;
  match?: FilterGridMatch<T>;
  status?: (shown: number, total: number) => string;
}) => {
  const [filterState, setFilterState] = React.useState(defaultFilter);
  const [queryState, setQueryState] = React.useState(defaultQuery);
  const [layoutState, setLayoutState] = React.useState(defaultLayout);
  const layout = layoutProp ?? layoutState;
  const id = React.useId();
  const filter = filterProp ?? filterState;
  const query = queryProp ?? queryState;

  const select = React.useCallback(
    (nextFilter: string, nextQuery: string) => {
      const term = nextQuery.trim();
      return items.filter(
        (item) =>
          (nextFilter === FILTER_ALL || item.tags.includes(nextFilter)) &&
          (term === "" || match(item, term))
      );
    },
    [items, match]
  );

  const visible = React.useMemo(
    () => select(filter, query),
    [select, filter, query]
  );

  const countFor = React.useCallback(
    (value: string) => select(value, query).length,
    [select, query]
  );

  const setFilter = React.useCallback(
    (next: string) => {
      if (next === filter) {
        return;
      }
      setFilterState(next);
      onFilterChange?.(next);
    },
    [filter, onFilterChange]
  );

  const setQuery = React.useCallback(
    (next: string) => {
      if (next === query) {
        return;
      }
      setQueryState(next);
      onQueryChange?.(next);
    },
    [query, onQueryChange]
  );

  const setLayout = React.useCallback(
    (next: FilterGridLayout) => {
      if (next === layout) {
        return;
      }
      setLayoutState(next);
      onLayoutChange?.(next);
    },
    [layout, onLayoutChange]
  );

  const context = React.useMemo(
    () => ({
      countFor,
      filter,
      layout,
      query,
      setFilter,
      setLayout,
      setQuery,
      total: items.length,
      visible: visible as FilterGridItem[],
    }),
    [
      countFor,
      filter,
      layout,
      query,
      setFilter,
      setLayout,
      setQuery,
      items.length,
      visible,
    ]
  );

  return (
    <MotionConfig reducedMotion="user" transition={GLIDE}>
      <LayoutGroup id={id}>
        <FilterGridContext.Provider value={context}>
          <div
            data-slot="filter-grid"
            data-layout={layout}
            className={cn(
              "bg-muted/60 ring-border/60 @container flex w-full flex-col rounded-[20px] p-1 ring-1 dark:bg-white/[0.03]",
              className
            )}
            {...props}
          >
            {children}
            <span aria-live="polite" aria-atomic className="sr-only">
              {status(visible.length, items.length)}
            </span>
          </div>
        </FilterGridContext.Provider>
      </LayoutGroup>
    </MotionConfig>
  );
};

/** The strip above the items, for a title, search and the layout switch. */
const FilterGridHeader = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="filter-grid-header"
    className={cn("flex min-h-10 items-center gap-2 py-1 pr-1 pl-3", className)}
    {...props}
  />
);

/** A heading with the number of items showing. */
const FilterGridTitle = ({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) => {
  const { visible } = useFilterGrid();
  return (
    <div
      data-slot="filter-grid-title"
      className={cn(
        "mr-auto flex min-w-0 items-center gap-2 text-sm font-medium",
        className
      )}
      {...props}
    >
      <span className="truncate">{children}</span>
      <span
        aria-hidden
        className="border-border/60 bg-background text-muted-foreground grid h-5 min-w-5 shrink-0 place-items-center rounded-md border px-1 text-xs font-normal dark:border-transparent dark:bg-white/[0.07]"
      >
        <Roll value={visible.length} />
      </span>
    </div>
  );
};

const FilterGridFilters = ({
  className,
  onKeyDown,
  ...props
}: React.ComponentProps<"div">) => {
  const { filter, setFilter } = useFilterGrid();
  const ref = React.useRef<HTMLDivElement>(null);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    const values = Array.from(
      ref.current?.querySelectorAll<HTMLElement>(
        '[role="radio"]:not([disabled])'
      ) ?? [],
      (radio) => radio.dataset.value ?? ""
    );
    const index = values.indexOf(filter);
    const previous = values[(index - 1 + values.length) % values.length];
    const next = values[(index + 1) % values.length];
    const target = {
      ArrowDown: next,
      ArrowLeft: previous,
      ArrowRight: next,
      ArrowUp: previous,
      End: values.at(-1),
      Home: values[0],
    }[event.key];
    if (target === undefined || event.defaultPrevented) {
      return;
    }
    event.preventDefault();
    setFilter(target);
    ref.current
      ?.querySelector<HTMLElement>(
        `[role="radio"][data-value="${CSS.escape(target)}"]`
      )
      ?.focus();
  };

  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label="Filter"
      data-slot="filter-grid-filters"
      onKeyDown={handleKeyDown}
      className={cn(
        "isolate flex items-center gap-0.5 overflow-x-auto px-1 pt-0.5 pb-1.5 [scrollbar-width:none]",
        className
      )}
      {...props}
    />
  );
};

const FilterGridFilter = ({
  value,
  count = true,
  className,
  children,
  onClick,
  ...props
}: Omit<React.ComponentProps<"button">, "value"> & {
  value: string;
  /** Show how many items match, following the search. */
  count?: boolean;
}) => {
  const { countFor, filter, setFilter } = useFilterGrid();
  const checked = value === filter;

  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      tabIndex={checked ? 0 : -1}
      data-value={value}
      data-state={checked ? "on" : "off"}
      data-slot="filter-grid-filter"
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) {
          setFilter(value);
        }
      }}
      className={cn(
        "text-muted-foreground hover:text-foreground data-[state=on]:text-foreground focus-visible:ring-ring/50 relative z-10 aria-checked:z-0 inline-flex h-7 shrink-0 cursor-pointer items-center justify-center rounded-lg px-2.5 text-[13px] font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
        className
      )}
      {...props}
    >
      {checked ? (
        <motion.span
          aria-hidden
          layoutId="indicator"
          data-slot="filter-grid-indicator"
          style={{ borderRadius: 8 }}
          className="bg-card absolute inset-0 shadow-[0_1px_2px_rgb(0_0_0/0.1)] dark:bg-white/[0.08] dark:shadow-none"
        />
      ) : null}
      <span
        data-slot="filter-grid-filter-label"
        className="relative inline-flex items-center gap-1.5"
      >
        {children}
        {count && (
          <>
            <span className="sr-only">{countFor(value)}</span>
            <span
              aria-hidden
              className="text-muted-foreground text-xs font-normal"
            >
              <Roll value={countFor(value)} />
            </span>
          </>
        )}
      </span>
    </button>
  );
};

const layoutIcons = { grid: LayoutGridIcon, list: ListIcon } as const;

const FilterGridLayoutToggle = ({
  labels = { grid: "Grid", list: "List" },
  className,
  onKeyDown,
  ...props
}: React.ComponentProps<"div"> & {
  /** Accessible names of the two options. */
  labels?: Record<FilterGridLayout, string>;
}) => {
  const { layout, setLayout } = useFilterGrid();
  const ref = React.useRef<HTMLDivElement>(null);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    const index = LAYOUTS.indexOf(layout);
    const target = {
      ArrowDown: LAYOUTS[(index + 1) % LAYOUTS.length],
      ArrowLeft: LAYOUTS[(index + LAYOUTS.length - 1) % LAYOUTS.length],
      ArrowRight: LAYOUTS[(index + 1) % LAYOUTS.length],
      ArrowUp: LAYOUTS[(index + LAYOUTS.length - 1) % LAYOUTS.length],
      End: LAYOUTS.at(-1),
      Home: LAYOUTS[0],
    }[event.key];
    if (target === undefined || event.defaultPrevented) {
      return;
    }
    event.preventDefault();
    setLayout(target);
    ref.current
      ?.querySelector<HTMLElement>(`[data-value="${target}"]`)
      ?.focus();
  };

  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label="Layout"
      data-slot="filter-grid-layout"
      onKeyDown={handleKeyDown}
      className={cn(
        "bg-foreground/[0.05] text-muted-foreground isolate inline-flex h-7.5 w-fit shrink-0 items-center rounded-[9px] p-0.5 dark:bg-white/[0.05]",
        className
      )}
      {...props}
    >
      {LAYOUTS.map((option) => {
        const checked = option === layout;
        const Icon = layoutIcons[option];
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={labels[option]}
            tabIndex={checked ? 0 : -1}
            data-value={option}
            data-state={checked ? "on" : "off"}
            onClick={() => setLayout(option)}
            className="hover:text-foreground focus-visible:ring-ring/50 data-[state=on]:text-foreground relative z-10 aria-checked:z-0 inline-flex h-full cursor-pointer items-center justify-center rounded-md px-2 transition-colors outline-none focus-visible:ring-[3px]"
          >
            {checked ? (
              <motion.span
                aria-hidden
                layoutId="layout-indicator"
                data-slot="filter-grid-layout-indicator"
                style={{ borderRadius: 7 }}
                className="bg-card absolute inset-0 shadow-[0_1px_2px_rgb(0_0_0/0.1)] dark:bg-neutral-800 dark:shadow-none"
              />
            ) : null}
            <Icon aria-hidden className="relative size-3.5" />
          </button>
        );
      })}
    </div>
  );
};

const FilterGridCellContext = React.createContext<{
  id: string | number;
} | null>(null);

/**
 * Names one part of an item (its image, its title) after the item, so the
 * part glides on its own between the grid card and the list row.
 */
const FilterGridItemPart = ({
  part,
  text = false,
  children,
}: {
  part: string;
  /** Keep the part's own size instead of stretching it (titles, labels). */
  text?: boolean;
  children: React.ReactElement;
}) => {
  const cell = React.useContext(FilterGridCellContext);
  if (!cell) {
    throw new Error(
      "FilterGridItemPart must be used within <FilterGridItems>."
    );
  }
  return (
    <motion.div
      layoutId={`part-${part}-${cell.id}`}
      layout={text ? "position" : true}
      data-slot="filter-grid-item-part"
      className="min-w-0"
    >
      {children}
    </motion.div>
  );
};

const FilterGridSearch = ({
  debounce = 150,
  className,
  onChange,
  onKeyDown,
  placeholder = "Search…",
  "aria-label": ariaLabel = "Search",
  ...props
}: Omit<React.ComponentProps<"input">, "value" | "defaultValue" | "type"> & {
  /** Milliseconds of idle typing before the grid filters. */
  debounce?: number;
}) => {
  const { query, setQuery } = useFilterGrid();
  const [draft, setDraft] = React.useState(query);
  const sent = React.useRef(query);
  const inputRef = React.useRef<HTMLInputElement>(null);

  // A query set from outside (controlled prop, reset) replaces the draft.
  React.useEffect(() => {
    if (query !== sent.current) {
      sent.current = query;
      setDraft(query);
    }
  }, [query]);

  const apply = React.useCallback(
    (next: string) => {
      sent.current = next;
      setQuery(next);
    },
    [setQuery]
  );

  // One transition after typing settles, not one per keystroke.
  React.useEffect(() => {
    if (draft === sent.current) {
      return;
    }
    const timer = window.setTimeout(() => apply(draft), debounce);
    return () => window.clearTimeout(timer);
  }, [draft, debounce, apply]);

  const clear = () => {
    setDraft("");
    apply("");
    inputRef.current?.focus();
  };

  return (
    <div
      data-slot="filter-grid-search"
      className={cn("relative min-w-0 flex-1 @md:max-w-48", className)}
    >
      <SearchIcon
        aria-hidden
        className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 z-10 size-3.5 -translate-y-1/2"
      />
      <Input
        ref={inputRef}
        type="search"
        value={draft}
        placeholder={placeholder}
        aria-label={ariaLabel}
        onChange={(event) => {
          onChange?.(event);
          setDraft(event.target.value);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) {
            return;
          }
          if (event.key === "Enter") {
            event.preventDefault();
            apply(draft);
          } else if (event.key === "Escape" && draft !== "") {
            event.preventDefault();
            clear();
          }
        }}
        className="bg-card border-border/60 h-7.5 rounded-[9px] px-7.5 text-[13px] shadow-[0_1px_2px_rgb(0_0_0/0.04)] md:text-[13px] dark:border-white/[0.06] dark:bg-white/[0.04] [&::-webkit-search-cancel-button]:appearance-none"
        {...props}
      />
      {draft === "" ? null : (
        <button
          type="button"
          aria-label="Clear search"
          onClick={clear}
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 absolute top-1/2 right-1.5 inline-flex size-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-[3px]"
        >
          <XIcon className="size-3.5" />
        </button>
      )}
    </div>
  );
};

/**
 * Reserves the height of the full, unfiltered grid so filtering never moves
 * what sits below it. Assumes rows of equal height, the usual filter grid.
 */
const useReservedHeight = (
  ref: React.RefObject<HTMLElement | null>,
  total: number,
  enabled: boolean
) => {
  React.useLayoutEffect(() => {
    const grid = ref.current;
    if (!grid) {
      return;
    }
    if (!enabled) {
      grid.style.minHeight = "";
      return;
    }
    const measure = () => {
      const cell = grid.querySelector<HTMLElement>("[data-filter-grid-cell]");
      if (!cell) {
        return;
      }
      const style = getComputedStyle(grid);
      const columns = style.gridTemplateColumns.split(" ").length;
      const rows = Math.ceil(total / columns);
      const gap = Number.parseFloat(style.rowGap) || 0;
      const chrome =
        Number.parseFloat(style.paddingTop) +
        Number.parseFloat(style.paddingBottom) +
        Number.parseFloat(style.borderTopWidth) +
        Number.parseFloat(style.borderBottomWidth);
      const height = rows * cell.offsetHeight + (rows - 1) * gap + chrome;
      grid.style.minHeight = `${Math.max(height, 0)}px`;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(grid);
    return () => observer.disconnect();
  }, [ref, total, enabled]);
};

const FilterGridItems = <T extends FilterGridItem = FilterGridItem>({
  children,
  empty = "Nothing matches.",
  reserveSpace = true,
  className,
  ...props
}: Omit<React.ComponentProps<"ul">, "children"> & {
  children: (
    item: T,
    index: number,
    layout: FilterGridLayout
  ) => React.ReactNode;
  /** Shown when no item matches the filter and search. */
  empty?: React.ReactNode;
  /** Keep the height of the unfiltered grid so the page never jumps. */
  reserveSpace?: boolean;
}) => {
  const { layout, total, visible } = useFilterGrid();
  const ref = React.useRef<HTMLUListElement>(null);
  useReservedHeight(ref, total, reserveSpace);

  return (
    <ul
      ref={ref}
      data-slot="filter-grid-items"
      data-layout={layout}
      data-empty={visible.length === 0 ? "" : undefined}
      className={cn(
        "bg-card ring-border/60 relative grid content-start overflow-hidden rounded-[16px] shadow-[0_1px_2px_rgb(0_0_0/0.05)] ring-1 data-[empty]:content-stretch dark:bg-neutral-950",
        layout === "grid"
          ? "grid-cols-2 gap-x-3 gap-y-4 p-3 @md:grid-cols-3"
          : "grid-cols-1",
        className
      )}
      {...props}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {visible.map((item, index) => (
          <motion.li
            key={item.id}
            layout
            initial={{ filter: "blur(4px)", opacity: 0, scale: 0.92 }}
            animate={{
              filter: "blur(0px)",
              opacity: 1,
              scale: 1,
              transition: { ...GLIDE, delay: Math.min(index, 8) * 0.03 },
            }}
            exit={{
              filter: "blur(4px)",
              opacity: 0,
              scale: 0.92,
              transition: { duration: 0.15 },
            }}
            data-filter-grid-cell
            data-slot="filter-grid-item"
            data-layout={layout}
            className="border-border/60 min-w-0 data-[layout=list]:border-t data-[layout=list]:first:border-t-transparent"
          >
            <FilterGridCellContext.Provider value={{ id: item.id }}>
              {children(item as T, index, layout)}
            </FilterGridCellContext.Provider>
          </motion.li>
        ))}
        {visible.length === 0 ? (
          <motion.li
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 0.1 } }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            data-slot="filter-grid-empty"
            className="text-muted-foreground col-span-full flex items-center justify-center p-6 text-center text-sm"
          >
            {empty}
          </motion.li>
        ) : null}
      </AnimatePresence>
    </ul>
  );
};

export {
  FILTER_ALL,
  FilterGrid,
  FilterGridFilter,
  FilterGridFilters,
  FilterGridHeader,
  FilterGridItemPart,
  FilterGridItems,
  FilterGridLayoutToggle,
  FilterGridSearch,
  FilterGridTitle,
};
export type { FilterGridItem, FilterGridLayout, FilterGridMatch };
