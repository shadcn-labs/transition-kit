"use client";

import { GripVerticalIcon } from "lucide-react";
import { MotionConfig, Reorder, useDragControls } from "motion/react";
import type { DragControls, HTMLMotionProps } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SPRING = { bounce: 0.2, duration: 0.4, type: "spring" } as const;

interface SortableListContextValue {
  values: unknown[];
  onReorder: (values: unknown[]) => void;
  announce: (message: string) => void;
}

const SortableListContext =
  React.createContext<SortableListContextValue | null>(null);

interface SortableListItemContextValue {
  value: unknown;
  label?: string;
  controls: DragControls;
}

const SortableListItemContext =
  React.createContext<SortableListItemContextValue | null>(null);

const useRequiredContext = <T,>(
  context: React.Context<T | null>,
  name: string
) => {
  const value = React.use(context);
  if (!value) {
    throw new Error(`${name} must be used inside its SortableList parent`);
  }
  return value;
};

type SortableListProps<T> = Omit<
  HTMLMotionProps<"ul">,
  "children" | "onReorder" | "values"
> & {
  children?: React.ReactNode;
  values: T[];
  onReorder: (values: T[]) => void;
};

const SortableList = <T,>({
  values,
  onReorder,
  className,
  children,
  ...props
}: SortableListProps<T>) => {
  const [message, setMessage] = React.useState("");
  const context = React.useMemo<SortableListContextValue>(
    () => ({
      announce: setMessage,
      onReorder: onReorder as (values: unknown[]) => void,
      values,
    }),
    [onReorder, values]
  );

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <SortableListContext value={context}>
        <Reorder.Group
          as="ul"
          axis="y"
          values={values}
          onReorder={onReorder}
          data-slot="sortable-list"
          className={cn("flex flex-col gap-1.5", className)}
          {...props}
        >
          {children}
        </Reorder.Group>
        <span aria-live="assertive" className="sr-only">
          {message}
        </span>
      </SortableListContext>
    </MotionConfig>
  );
};

type SortableListItemProps<T> = Omit<
  HTMLMotionProps<"li">,
  "children" | "value" | "values" | "layout" | "dragListener" | "dragControls"
> & {
  children?: React.ReactNode;
  value: T;
  /** Name read out when the item is moved with the keyboard. */
  label?: string;
};

const SortableListItem = <T,>({
  value,
  label,
  className,
  children,
  ...props
}: SortableListItemProps<T>) => {
  const controls = useDragControls();
  const context = React.useMemo(
    () => ({ controls, label, value }),
    [controls, label, value]
  );

  return (
    <SortableListItemContext value={context}>
      <Reorder.Item
        as="li"
        value={value}
        dragListener={false}
        dragControls={controls}
        whileDrag={{
          boxShadow: "0 8px 30px -12px rgb(0 0 0 / 0.25)",
          scale: 1.03,
          zIndex: 10,
        }}
        data-slot="sortable-list-item"
        className={cn(
          "bg-card text-foreground relative flex items-center gap-3 rounded-[10px] px-2.5 py-2 text-sm shadow-[0_1px_2px_rgb(0_0_0/0.06)] dark:bg-background dark:shadow-none",
          className
        )}
        {...props}
      >
        {children}
      </Reorder.Item>
    </SortableListItemContext>
  );
};

type SortableListHandleProps = React.ComponentProps<"button">;

const SortableListHandle = ({
  className,
  children,
  onPointerDown,
  onKeyDown,
  ...props
}: SortableListHandleProps) => {
  const list = useRequiredContext(SortableListContext, "SortableListHandle");
  const item = useRequiredContext(
    SortableListItemContext,
    "SortableListHandle"
  );
  const index = list.values.indexOf(item.value);
  const name = item.label ?? "item";

  const move = (to: number) => {
    if (to < 0 || to >= list.values.length || to === index) {
      return;
    }
    const next = [...list.values];
    next.splice(index, 1);
    next.splice(to, 0, item.value);
    list.onReorder(next);
    list.announce(
      `Moved ${name} to position ${to + 1} of ${list.values.length}`
    );
  };

  return (
    <button
      type="button"
      data-slot="sortable-list-handle"
      aria-label={`Reorder ${name}, position ${index + 1} of ${list.values.length}. Use the arrow keys to move it.`}
      className={cn(
        "text-muted-foreground/50 hover:text-foreground focus-visible:ring-ring/50 flex size-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-md outline-none focus-visible:ring-[3px] active:cursor-grabbing [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        if (!event.defaultPrevented) {
          event.preventDefault();
          item.controls.start(event);
        }
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        const target = {
          ArrowDown: index + 1,
          ArrowUp: index - 1,
          End: list.values.length - 1,
          Home: 0,
        }[event.key];
        if (target !== undefined) {
          event.preventDefault();
          move(target);
        }
      }}
      {...props}
    >
      {children ?? <GripVerticalIcon aria-hidden="true" />}
    </button>
  );
};

export { SortableList, SortableListHandle, SortableListItem };
export type {
  SortableListHandleProps,
  SortableListItemProps,
  SortableListProps,
};
