"use client";

import { LayoutGridIcon, ListIcon, SearchIcon, XIcon } from "lucide-react";
import * as React from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { tk, useTransitionNames } from "@/registry/ui/ui-transition";
import type { TransitionNames } from "@/registry/ui/ui-transition";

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

interface FilterGridContextValue {
  filter: string;
  query: string;
  layout: FilterGridLayout;
  visible: FilterGridItem[];
  total: number;
  name: TransitionNames;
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
  const name = useTransitionNames();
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

  const setFilter = React.useCallback(
    (next: string) => {
      if (next === filter) {
        return;
      }
      // Always animated, even when the items stay: the chip highlight glides.
      React.startTransition(() => {
        setFilterState(next);
        onFilterChange?.(next);
      });
    },
    [filter, onFilterChange]
  );

  const setQuery = React.useCallback(
    (next: string) => {
      if (next === query) {
        return;
      }
      const update = () => {
        setQueryState(next);
        onQueryChange?.(next);
      };
      // Typing a space or a letter that keeps the same results animates nothing.
      const nextVisible = select(filter, next);
      const unchanged =
        nextVisible.length === visible.length &&
        nextVisible.every((item, index) => item.id === visible[index]?.id);
      if (unchanged) {
        update();
      } else {
        React.startTransition(update);
      }
    },
    [query, onQueryChange, select, filter, visible]
  );

  const setLayout = React.useCallback(
    (next: FilterGridLayout) => {
      if (next === layout) {
        return;
      }
      React.startTransition(() => {
        setLayoutState(next);
        onLayoutChange?.(next);
      });
    },
    [layout, onLayoutChange]
  );

  const context = React.useMemo(
    () => ({
      filter,
      layout,
      name,
      query,
      setFilter,
      setLayout,
      setQuery,
      total: items.length,
      visible: visible as FilterGridItem[],
    }),
    [
      filter,
      layout,
      name,
      query,
      setFilter,
      setLayout,
      setQuery,
      items.length,
      visible,
    ]
  );

  return (
    <FilterGridContext.Provider value={context}>
      <div
        data-slot="filter-grid"
        data-layout={layout}
        className={cn("@container flex w-full flex-col gap-4", className)}
        {...props}
      >
        {children}
        <span aria-live="polite" aria-atomic className="sr-only">
          {status(visible.length, items.length)}
        </span>
      </div>
    </FilterGridContext.Provider>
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
      className={cn("flex flex-wrap items-center gap-1.5", className)}
      {...props}
    />
  );
};

const FilterGridFilter = ({
  value,
  className,
  children,
  onClick,
  ...props
}: Omit<React.ComponentProps<"button">, "value"> & { value: string }) => {
  const { filter, name, setFilter } = useFilterGrid();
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
        "border-border/60 text-muted-foreground hover:text-foreground data-[state=on]:text-primary-foreground focus-visible:ring-ring/50 relative inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      {/* Rendered in one chip at a time: React pairs the old and new highlight. */}
      {checked ? (
        <React.ViewTransition
          name={name("indicator")}
          default="none"
          share={tk("tk-morph")}
        >
          <span
            aria-hidden
            data-slot="filter-grid-indicator"
            className="bg-primary absolute -inset-px rounded-full"
          />
        </React.ViewTransition>
      ) : null}
      {/*
       * Every label is captured and raised with tk-top, so the gliding
       * highlight never covers one, whichever direction it travels.
       * data-checked-value changes with every selection, which is what makes
       * React capture it.
       */}
      <React.ViewTransition default="none" update={tk("tk-morph", "tk-top")}>
        <span
          data-slot="filter-grid-filter-label"
          data-checked-value={filter}
          className="relative inline-flex items-center gap-1.5"
        >
          {children}
        </span>
      </React.ViewTransition>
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
  const { layout, name, setLayout } = useFilterGrid();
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
        "border-border/60 bg-muted/70 text-muted-foreground inline-flex h-8 w-fit shrink-0 items-center rounded-lg border p-0.5 dark:border-white/[0.06] dark:bg-white/[0.04]",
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
            className="hover:text-foreground focus-visible:ring-ring/50 data-[state=on]:text-foreground relative inline-flex h-full cursor-pointer items-center justify-center rounded-md px-2 transition-colors outline-none focus-visible:ring-[3px]"
          >
            {checked ? (
              <React.ViewTransition
                name={name("layout-indicator")}
                default="none"
                share={tk("tk-morph")}
              >
                <span
                  aria-hidden
                  data-slot="filter-grid-layout-indicator"
                  className="bg-card absolute inset-0 rounded-md shadow-[0_1px_2px_rgb(0_0_0/0.1)] dark:bg-neutral-800 dark:shadow-none"
                />
              </React.ViewTransition>
            ) : null}
            <React.ViewTransition
              default="none"
              update={tk("tk-morph", "tk-top")}
            >
              <Icon
                aria-hidden
                data-layout={layout}
                className="relative size-4"
              />
            </React.ViewTransition>
          </button>
        );
      })}
    </div>
  );
};

const FilterGridCellContext = React.createContext<{
  id: string | number;
  delay: string | false;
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
  const { name } = useFilterGrid();
  const cell = React.useContext(FilterGridCellContext);
  if (!cell) {
    throw new Error(
      "FilterGridItemPart must be used within <FilterGridItems>."
    );
  }
  return (
    <React.ViewTransition
      name={name("part", part, cell.id)}
      default={tk("tk-morph", text && "tk-text", cell.delay)}
      enter="none"
      exit="none"
    >
      {children}
    </React.ViewTransition>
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
      className={cn("relative w-full @lg:w-56", className)}
    >
      <SearchIcon
        aria-hidden
        className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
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
        className="h-8 px-8 [&::-webkit-search-cancel-button]:appearance-none"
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
        "grid content-start gap-3 data-[empty]:content-stretch",
        layout === "grid"
          ? "grid-cols-2 @sm:grid-cols-3 @lg:grid-cols-4"
          : "grid-cols-1",
        className
      )}
      {...props}
    >
      {visible.map((item, index) => {
        // Matches glide to their new cell, new ones pop in one after another
        // and the rest pop out.
        const delay = index > 0 && `tk-delay-${Math.min(index, 8)}`;
        const transition = tk("tk-morph", "tk-pop", delay);
        return (
          <React.ViewTransition
            key={item.id}
            default="none"
            update={transition}
            enter={transition}
            exit={transition}
          >
            <li
              data-filter-grid-cell
              data-slot="filter-grid-item"
              data-layout={layout}
              className="min-w-0"
            >
              <FilterGridCellContext.Provider value={{ delay, id: item.id }}>
                {children(item as T, index, layout)}
              </FilterGridCellContext.Provider>
            </li>
          </React.ViewTransition>
        );
      })}
      {visible.length === 0 ? (
        <React.ViewTransition
          default="none"
          enter={tk("tk-fade")}
          exit={tk("tk-fade")}
        >
          <li
            data-slot="filter-grid-empty"
            className="text-muted-foreground col-span-full flex items-center justify-center p-6 text-center text-sm"
          >
            {empty}
          </li>
        </React.ViewTransition>
      ) : null}
    </ul>
  );
};

export {
  FILTER_ALL,
  FilterGrid,
  FilterGridFilter,
  FilterGridFilters,
  FilterGridItemPart,
  FilterGridItems,
  FilterGridLayoutToggle,
  FilterGridSearch,
};
export type { FilterGridItem, FilterGridLayout, FilterGridMatch };
