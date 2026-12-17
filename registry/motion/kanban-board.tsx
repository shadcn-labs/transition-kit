"use client";

import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import type { HTMLMotionProps, MotionValue } from "motion/react";
import * as React from "react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/utils";

const SPRING = { bounce: 0.2, duration: 0.45, type: "spring" } as const;
const ACTIVATION_DISTANCE = 4;

interface KanbanItem {
  id: string;
  column: string;
}

interface DragState {
  id: string;
  mode: "pointer" | "keyboard";
  origin: KanbanItem[];
  width: number;
  dropping: boolean;
  moved: boolean;
}

interface KanbanBoardContextValue {
  items: KanbanItem[];
  drag: DragState | null;
  prefix: string;
  instructionsId: string;
  x: MotionValue<number>;
  y: MotionValue<number>;
  rotate: MotionValue<number>;
  startPointerDrag: (
    event: React.PointerEvent<HTMLElement>,
    id: string
  ) => void;
  onCardKeyDown: (event: React.KeyboardEvent<HTMLElement>, id: string) => void;
}

const KanbanBoardContext = React.createContext<KanbanBoardContextValue | null>(
  null
);

interface KanbanCardContextValue {
  item: KanbanItem;
  overlay: boolean;
}

const KanbanCardContext = React.createContext<KanbanCardContextValue | null>(
  null
);

const useRequiredContext = <T,>(
  context: React.Context<T | null>,
  name: string
) => {
  const value = React.use(context);
  if (!value) {
    throw new Error(`${name} must be used inside a KanbanBoard`);
  }
  return value;
};

const moveItem = <T extends KanbanItem>(
  items: T[],
  id: string,
  column: string,
  index: number
) => {
  const item = items.find((entry) => entry.id === id);
  if (!item) {
    return items;
  }
  const rest = items.filter((entry) => entry.id !== id);
  const siblings = rest.filter((entry) => entry.column === column);
  let at = rest.length;
  if (index < siblings.length) {
    at = rest.indexOf(siblings[index]);
  } else if (siblings.length > 0) {
    at = rest.indexOf(siblings.at(-1) as T) + 1;
  }
  rest.splice(at, 0, { ...item, column });
  return rest;
};

const positionOf = (items: KanbanItem[], id: string) => {
  const item = items.find((entry) => entry.id === id);
  if (!item) {
    return { column: "", index: -1, size: 0 };
  }
  const siblings = items.filter((entry) => entry.column === item.column);
  return {
    column: item.column,
    index: siblings.indexOf(item),
    size: siblings.length,
  };
};

const distanceTo = (rect: DOMRect, x: number, y: number) =>
  Math.max(rect.left - x, 0, x - rect.right) +
  Math.max(rect.top - y, 0, y - rect.bottom);

type KanbanBoardProps<T extends KanbanItem> = Omit<
  React.ComponentProps<"div">,
  "defaultValue"
> & {
  items?: T[];
  defaultItems?: T[];
  onItemsChange?: (items: T[]) => void;
};

const KanbanBoard = <T extends KanbanItem>({
  items: itemsProp,
  defaultItems,
  onItemsChange,
  className,
  children,
  ...props
}: KanbanBoardProps<T>) => {
  const [innerItems, setInnerItems] = React.useState<T[]>(defaultItems ?? []);
  const items = itemsProp ?? innerItems;
  const [drag, setDrag] = React.useState<DragState | null>(null);
  const [message, setMessage] = React.useState("");
  const reduceMotion = useReducedMotion();
  const prefix = React.useId();
  const instructionsId = `${prefix}-instructions`;
  const boardRef = React.useRef<HTMLDivElement>(null);
  const itemsRef = React.useRef(items);
  const dragRef = React.useRef(drag);

  React.useLayoutEffect(() => {
    itemsRef.current = items;
    dragRef.current = drag;
  });

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const tilt = useMotionValue(1);
  const velocityX = useVelocity(x);
  const rotate = useSpring(
    useTransform([velocityX, tilt], ([velocity, amount]) =>
      reduceMotion
        ? 0
        : Math.max(-8, Math.min(8, (velocity as number) / 120)) *
          (amount as number)
    ),
    { damping: 20, stiffness: 300 }
  );

  const commit = React.useCallback(
    (next: T[]) => {
      itemsRef.current = next;
      if (itemsProp === undefined) {
        setInnerItems(next);
      }
      onItemsChange?.(next);
    },
    [itemsProp, onItemsChange]
  );

  const titleOf = (column: string) =>
    boardRef.current?.querySelector<HTMLElement>(
      `[data-slot=kanban-column][data-value="${CSS.escape(column)}"]`
    )?.dataset.title ?? column;

  const cardElement = (id: string) =>
    boardRef.current?.querySelector<HTMLElement>(
      `[data-kanban-card="${CSS.escape(id)}"]`
    ) ?? null;

  const columnOrder = () =>
    [
      ...(boardRef.current?.querySelectorAll<HTMLElement>(
        "[data-slot=kanban-column]"
      ) ?? []),
    ].map((column) => column.dataset.value ?? "");

  const finishDrop = React.useCallback(
    (id: string, cancelled: boolean) => {
      const settle = async () => {
        const { column, index } = positionOf(itemsRef.current, id);
        setMessage(
          cancelled
            ? "Move cancelled."
            : `Dropped in ${titleOf(column)}, position ${index + 1}.`
        );
        const card = cardElement(id);
        const list = card?.parentElement;
        if (!card || !list || reduceMotion) {
          setDrag(null);
          return;
        }
        const rect = list.getBoundingClientRect();
        tilt.set(0);
        setDrag((current) => current && { ...current, dropping: true });
        await Promise.all([
          animate(x, rect.left + card.offsetLeft, SPRING),
          animate(y, rect.top + card.offsetTop, SPRING),
        ]);
        setDrag(null);
      };
      requestAnimationFrame(() => {
        settle();
      });
    },
    [reduceMotion, tilt, x, y]
  );

  const startPointerDrag = React.useCallback(
    (event: React.PointerEvent<HTMLElement>, id: string) => {
      if (
        event.button !== 0 ||
        dragRef.current ||
        (event.target as HTMLElement).closest(
          "button, a, input, textarea, select, [contenteditable]"
        )
      ) {
        return;
      }
      const card = event.currentTarget;
      const startX = event.clientX;
      const startY = event.clientY;
      let offsetX = 0;
      let offsetY = 0;
      let width = 0;
      let height = 0;
      let started = false;
      const controller = new AbortController();

      const onMove = (move: PointerEvent) => {
        if (!started) {
          if (
            Math.hypot(move.clientX - startX, move.clientY - startY) <
            ACTIVATION_DISTANCE
          ) {
            return;
          }
          started = true;
          const rect = card.getBoundingClientRect();
          offsetX = startX - rect.left;
          offsetY = startY - rect.top;
          ({ width, height } = rect);
          tilt.set(1);
          x.jump(rect.left);
          y.jump(rect.top);
          const next: DragState = {
            dropping: false,
            id,
            mode: "pointer",
            moved: false,
            origin: itemsRef.current,
            width,
          };
          dragRef.current = next;
          setDrag(next);
          setMessage("Picked up.");
        }
        x.set(move.clientX - offsetX);
        y.set(move.clientY - offsetY);

        const centerX = move.clientX - offsetX + width / 2;
        const centerY = move.clientY - offsetY + height / 2;
        const columns = [
          ...(boardRef.current?.querySelectorAll<HTMLElement>(
            "[data-slot=kanban-column]"
          ) ?? []),
        ];
        let target: HTMLElement | undefined;
        let best = Number.POSITIVE_INFINITY;
        for (const column of columns) {
          const distance = distanceTo(
            column.getBoundingClientRect(),
            centerX,
            centerY
          );
          if (distance < best) {
            best = distance;
            target = column;
          }
        }
        const list = target?.querySelector<HTMLElement>(
          "[data-slot=kanban-column-content]"
        );
        const value = target?.dataset.value;
        if (!list || value === undefined) {
          return;
        }
        const { top } = list.getBoundingClientRect();
        const index = [
          ...list.querySelectorAll<HTMLElement>("[data-kanban-card]"),
        ].filter(
          (sibling) =>
            sibling.dataset.kanbanCard !== id &&
            top + sibling.offsetTop + sibling.offsetHeight / 2 < centerY
        ).length;
        const current = positionOf(itemsRef.current, id);
        if (current.column !== value || current.index !== index) {
          commit(moveItem(itemsRef.current as T[], id, value, index));
          if (current.column !== value) {
            setDrag((state) => state && { ...state, moved: true });
          }
        }
      };

      const stop = (cancelled: boolean) => {
        controller.abort();
        if (!started) {
          return;
        }
        if (cancelled && dragRef.current) {
          commit(dragRef.current.origin as T[]);
        }
        finishDrop(id, cancelled);
      };
      const { signal } = controller;
      window.addEventListener("pointermove", onMove, { signal });
      window.addEventListener("pointerup", () => stop(false), { signal });
      window.addEventListener("pointercancel", () => stop(false), { signal });
      window.addEventListener(
        "keydown",
        (key) => {
          if (key.key === "Escape") {
            key.preventDefault();
            stop(true);
          }
        },
        { signal }
      );
    },
    [commit, finishDrop, tilt, x, y]
  );

  const onCardKeyDown = (
    event: React.KeyboardEvent<HTMLElement>,
    id: string
  ) => {
    const lifted = drag?.mode === "keyboard" && drag.id === id;
    const { column, index, size } = positionOf(items, id);
    const order = columnOrder();
    const columnIndex = order.indexOf(column);

    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      if (drag && !lifted) {
        return;
      }
      if (lifted) {
        setDrag(null);
        setMessage(`Dropped in ${titleOf(column)}, position ${index + 1}.`);
      } else {
        setDrag({
          dropping: false,
          id,
          mode: "keyboard",
          moved: false,
          origin: items,
          width: 0,
        });
        setMessage(
          `Picked up. In ${titleOf(column)}, position ${index + 1} of ${size}. Use the arrow keys to move, Space to drop, Escape to cancel.`
        );
      }
      return;
    }

    if (event.key === "Escape" && lifted) {
      event.preventDefault();
      commit(drag.origin as T[]);
      setDrag(null);
      setMessage("Move cancelled.");
      return;
    }

    const step = {
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
    }[event.key];
    if (!step) {
      return;
    }
    event.preventDefault();
    const nextColumn = order[columnIndex + step[0]];
    if (nextColumn === undefined) {
      return;
    }

    if (lifted) {
      const targetSize = items.filter(
        (entry) => entry.column === nextColumn && entry.id !== id
      ).length;
      const nextIndex = Math.max(
        0,
        Math.min(step[0] === 0 ? index + step[1] : index, targetSize)
      );
      if (nextColumn === column && nextIndex === index) {
        return;
      }
      commit(moveItem(items as T[], id, nextColumn, nextIndex));
      setMessage(
        `${titleOf(nextColumn)}, position ${nextIndex + 1} of ${targetSize + 1}.`
      );
      return;
    }

    const targets = items.filter((entry) => entry.column === nextColumn);
    const target =
      targets[Math.max(0, Math.min(index + step[1], targets.length - 1))];
    if (target) {
      cardElement(target.id)?.focus();
    }
  };

  React.useLayoutEffect(() => {
    if (drag?.mode !== "keyboard") {
      return;
    }
    const card = boardRef.current?.querySelector<HTMLElement>(
      `[data-kanban-card="${CSS.escape(drag.id)}"]`
    );
    if (card && document.activeElement !== card) {
      card.focus();
    }
  }, [drag, items]);

  const context: KanbanBoardContextValue = {
    drag,
    instructionsId,
    items,
    onCardKeyDown,
    prefix,
    rotate,
    startPointerDrag,
    x,
    y,
  };

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <KanbanBoardContext value={context}>
        <div
          ref={boardRef}
          role="group"
          data-slot="kanban-board"
          data-dragging={drag?.mode === "pointer" ? "" : undefined}
          className={cn(
            "@container w-full data-dragging:cursor-grabbing data-dragging:[&_*]:cursor-grabbing",
            className
          )}
          {...props}
        >
          <div className="grid grid-cols-1 items-start gap-(--kanban-gap,0.75rem) @lg:items-stretch @lg:auto-cols-fr @lg:grid-flow-col @lg:grid-cols-none">
            {children}
          </div>
        </div>
        <p id={instructionsId} className="sr-only">
          Press Space or Enter to pick up a card, the arrow keys to move it,
          Space or Enter to drop it and Escape to cancel. When no card is picked
          up, the arrow keys move focus between cards.
        </p>
        <span aria-live="assertive" aria-atomic="true" className="sr-only">
          {message}
        </span>
      </KanbanBoardContext>
    </MotionConfig>
  );
};

const KanbanCount = ({ value }: { value: number }) => {
  const [state, setState] = React.useState({ direction: 1, value });
  if (state.value !== value) {
    setState({ direction: value > state.value ? 1 : -1, value });
  }

  return (
    <span
      data-slot="kanban-column-count"
      className="text-muted-foreground relative grid overflow-hidden text-xs tabular-nums"
    >
      <AnimatePresence
        mode="popLayout"
        initial={false}
        custom={state.direction}
      >
        <motion.span
          key={value}
          custom={state.direction}
          variants={{
            enter: (direction: number) => ({ opacity: 0, y: direction * 10 }),
            exit: (direction: number) => ({ opacity: 0, y: direction * -10 }),
            idle: { opacity: 1, y: 0 },
          }}
          initial="enter"
          animate="idle"
          exit="exit"
          className="block"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};

type KanbanColumnProps<T extends KanbanItem> = Omit<
  React.ComponentProps<"section">,
  "children" | "title"
> & {
  value: string;
  title: string;
  /** Shown before the title, e.g. a colored dot. */
  icon?: React.ReactNode;
  /** Shown at the end of the header, e.g. the column's total. */
  meta?: React.ReactNode;
  /** Buttons at the end of the header, e.g. an add button. */
  actions?: React.ReactNode;
  /** Renders a card. Return a `<KanbanCard>`. */
  children: (item: T) => React.ReactNode;
  /** Shown when the column has no cards. */
  empty?: React.ReactNode;
};

const KanbanColumn = <T extends KanbanItem>({
  value,
  title,
  icon,
  meta,
  actions,
  children,
  empty = "No cards",
  className,
  ...props
}: KanbanColumnProps<T>) => {
  const board = useRequiredContext(KanbanBoardContext, "KanbanColumn");
  const headingId = React.useId();
  const cards = board.items.filter((item) => item.column === value) as T[];
  const { drag } = board;
  const dragged =
    drag?.mode === "pointer"
      ? cards.find((card) => card.id === drag.id)
      : undefined;

  return (
    <section
      aria-labelledby={headingId}
      data-slot="kanban-column"
      data-value={value}
      data-title={title}
      data-active={
        board.drag && cards.some((card) => card.id === board.drag?.id)
          ? ""
          : undefined
      }
      className={cn(
        "border-border/60 bg-muted/50 flex min-w-0 flex-col rounded-[14px] border p-1.5 transition-colors dark:border-white/[0.06] dark:bg-card",
        "data-active:bg-muted/80 dark:data-active:bg-muted/60",
        className
      )}
      {...props}
    >
      <header className="flex h-8 items-center gap-2 pr-1 pl-2 mb-1.5">
        {icon}
        <h3 id={headingId} className="truncate text-sm font-medium">
          {title}
        </h3>
        <KanbanCount value={cards.length} />
        <span className="flex-1" />
        {meta !== undefined && (
          <span
            data-slot="kanban-column-meta"
            className="text-muted-foreground shrink-0 text-xs tabular-nums"
          >
            {meta}
          </span>
        )}
        {actions}
      </header>
      <ul
        data-slot="kanban-column-content"
        className="relative flex min-h-16 flex-1 flex-col gap-1.5"
      >
        {cards.map((item) => (
          <KanbanCardContext key={item.id} value={{ item, overlay: false }}>
            {children(item)}
          </KanbanCardContext>
        ))}
        {cards.length === 0 && (
          <li className="text-muted-foreground grid h-16 place-items-center rounded-xl border border-dashed border-foreground/10 text-xs">
            {empty}
          </li>
        )}
      </ul>
      {dragged &&
        drag &&
        createPortal(
          <MotionConfig reducedMotion="user" transition={SPRING}>
            <motion.div
              aria-hidden="true"
              data-slot="kanban-card-overlay"
              className="pointer-events-none fixed top-0 left-0 z-50 rounded-xl"
              style={{
                rotate: board.rotate,
                width: drag.width,
                x: board.x,
                y: board.y,
              }}
              initial={
                drag.moved
                  ? false
                  : { boxShadow: "0 1px 2px rgb(0 0 0 / 0.06)", scale: 1 }
              }
              animate={
                drag.dropping
                  ? { boxShadow: "0 1px 2px rgb(0 0 0 / 0.06)", scale: 1 }
                  : {
                      boxShadow: "0 16px 40px -12px rgb(0 0 0 / 0.3)",
                      scale: 1.04,
                    }
              }
            >
              <KanbanCardContext value={{ item: dragged, overlay: true }}>
                {children(dragged)}
              </KanbanCardContext>
            </motion.div>
          </MotionConfig>,
          document.body
        )}
    </section>
  );
};

type KanbanCardProps = Omit<
  HTMLMotionProps<"li">,
  "layout" | "layoutId" | "children"
> & {
  children?: React.ReactNode;
  /** Name read out to screen readers. */
  label?: string;
};

const KanbanCard = ({
  label,
  className,
  children,
  onPointerDown,
  onKeyDown,
  ...props
}: KanbanCardProps) => {
  const board = useRequiredContext(KanbanBoardContext, "KanbanCard");
  const { item, overlay } = useRequiredContext(KanbanCardContext, "KanbanCard");
  const surface =
    "bg-card text-foreground relative block rounded-xl text-sm shadow-[0_1px_2px_rgb(0_0_0/0.06)] select-none dark:bg-background dark:shadow-none";

  if (overlay) {
    return (
      <div data-slot="kanban-card" className={cn(surface, className)}>
        {children}
      </div>
    );
  }

  const dragging = board.drag?.id === item.id;
  const placeholder = dragging && board.drag?.mode === "pointer";
  const lifted = dragging && board.drag?.mode === "keyboard";

  return (
    <motion.li
      layout="position"
      layoutId={`${board.prefix}-${item.id}`}
      data-kanban-card={item.id}
      data-slot="kanban-card"
      data-placeholder={placeholder ? "" : undefined}
      tabIndex={0}
      aria-label={label}
      aria-roledescription="draggable card"
      aria-describedby={board.instructionsId}
      aria-pressed={lifted}
      animate={{ scale: lifted ? 1.03 : 1 }}
      className={cn(
        surface,
        "focus-visible:ring-ring/50 cursor-grab touch-none outline-none focus-visible:ring-[3px]",
        "transition-shadow",
        lifted &&
          "z-10 shadow-[0_12px_32px_-12px_rgb(0_0_0/0.3)] dark:shadow-[0_12px_32px_-12px_rgb(0_0_0/0.6)]",
        "data-placeholder:border-transparent data-placeholder:bg-transparent data-placeholder:shadow-none data-placeholder:outline-1 data-placeholder:-outline-offset-1 data-placeholder:outline-foreground/15 data-placeholder:outline-dashed data-placeholder:[&>*]:invisible",
        className
      )}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        if (!event.defaultPrevented) {
          board.startPointerDrag(event, item.id);
        }
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (!event.defaultPrevented && event.target === event.currentTarget) {
          board.onCardKeyDown(event, item.id);
        }
      }}
      {...props}
    >
      {children}
    </motion.li>
  );
};

export { KanbanBoard, KanbanCard, KanbanColumn, moveItem };
export type {
  KanbanBoardProps,
  KanbanCardProps,
  KanbanColumnProps,
  KanbanItem,
};
