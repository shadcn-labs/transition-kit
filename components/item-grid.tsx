"use client";

import { Link } from "@tanstack/react-router";
import { ArrowRightIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import { NewBadge, ProBadge } from "@/components/pro-badge";
import { TransitionStylePreview } from "@/components/transition-preview";
import { docsSplatForItem } from "@/lib/docs";
import { cn } from "@/lib/utils";
import { items } from "@/registry/items";
import type { ItemGroup, ItemKind, ItemSource } from "@/registry/items";

type CardItem = Pick<ItemSource, "name" | "title" | "description"> & {
  isNew?: boolean;
  pro?: boolean;
};

const docsLink = (name: string) => ({
  params: { _splat: docsSplatForItem(name) },
  to: "/docs/$" as const,
  viewTransition: { types: ["nav-forward"] },
});

export const ItemCard = ({
  item,
  preview,
  meta,
  linked = false,
  className,
  ...props
}: ComponentProps<"article"> & {
  item: CardItem;
  /** Interactive, so it is rendered outside the docs link. */
  preview?: ReactNode;
  meta?: string;
  /** The preview is only a picture, so the whole card links to the docs. */
  linked?: boolean;
}) => (
  <article
    data-slot="item-card"
    className={cn(
      "preview-shell flex min-w-0 flex-col",
      linked && "relative",
      className
    )}
    {...props}
  >
    {preview && (
      <div className="preview-panel flex flex-1 flex-col overflow-hidden">
        {preview}
      </div>
    )}
    <div
      className={cn(
        "mt-auto rounded-[calc(var(--radius-xl)-4px)] transition-colors duration-150 has-[[data-slot=item-card-link]:hover]:bg-background/60",
        !preview && "preview-panel"
      )}
    >
      <Link
        {...docsLink(item.name)}
        data-slot="item-card-link"
        className={cn(
          "group/link focus-visible:ring-ring/50 flex items-center justify-between gap-4 rounded-[inherit] px-3 py-3 outline-none focus-visible:ring-[3px] focus-visible:ring-inset",
          linked && "after:absolute after:inset-0"
        )}
      >
        <span className="flex min-w-0 flex-col gap-1">
          <span className="text-foreground flex items-center gap-2 text-sm font-medium">
            {item.title}
            {item.pro && <ProBadge />}
            {item.isNew && !item.pro && <NewBadge />}
            {meta && (
              <span className="text-muted-foreground text-xs font-normal">
                {meta}
              </span>
            )}
          </span>
          {!preview && (
            <span className="text-muted-foreground line-clamp-2 text-sm">
              {item.description}
            </span>
          )}
        </span>
        <ArrowRightIcon
          className="text-muted-foreground size-4 shrink-0 transition-transform duration-150 group-hover/link:translate-x-0.5"
          aria-hidden="true"
        />
      </Link>
    </div>
  </article>
);

/** Cards for a group's styles, linking to their docs pages. */
export const ItemGrid = ({
  group,
  kind,
  className,
}: {
  group: ItemGroup;
  kind?: ItemKind;
  className?: string;
}) => {
  const visible = items.filter(
    (item) =>
      item.group === group && (kind ? item.kind === kind : item.kind !== "core")
  );

  return (
    <div
      className={cn("not-prose mt-6 grid gap-4 sm:grid-cols-2", className)}
      data-slot="item-grid"
    >
      {visible.map((item) => (
        <ItemCard
          key={item.name}
          item={item}
          preview={
            item.kind === "style" ? (
              <TransitionStylePreview name={item.name} />
            ) : undefined
          }
        />
      ))}
    </div>
  );
};
