"use client";

import { Link } from "@tanstack/react-router";
import { ArrowRightIcon } from "lucide-react";
import type { ReactNode } from "react";

import { NewBadge, ProBadge } from "@/components/pro-badge";
import { useSeen } from "@/hooks/use-seen";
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

const playPreview = (event: React.SyntheticEvent<HTMLElement>) => {
  void event.currentTarget.querySelector("video")?.play();
};

const pausePreview = (event: React.SyntheticEvent<HTMLElement>) => {
  event.currentTarget.querySelector("video")?.pause();
};

const PreviewVideo = ({ src }: { src: string }) => {
  const [ref, seen] = useSeen<HTMLVideoElement>();
  return (
    <video
      ref={ref}
      src={seen ? `${src}#t=0.1` : undefined}
      className="size-full object-cover"
      muted
      loop
      playsInline
      preload="metadata"
    />
  );
};

export const ItemCard = ({
  item,
  preview,
  video,
  meta,
  className,
}: {
  item: CardItem;
  /** Interactive, so it is rendered outside the docs link. */
  preview?: ReactNode;
  video?: string;
  meta?: string;
  className?: string;
}) => (
  <article
    data-slot="item-card"
    className={cn("preview-shell flex min-w-0 flex-col", className)}
    {...(video && {
      onBlur: pausePreview,
      onFocus: playPreview,
      onMouseEnter: playPreview,
      onMouseLeave: pausePreview,
    })}
  >
    {video && (
      <Link
        {...docsLink(item.name)}
        tabIndex={-1}
        aria-hidden
        data-slot="item-card-link"
        className="preview-panel bg-muted aspect-video overflow-hidden"
      >
        <PreviewVideo src={video} />
      </Link>
    )}
    {preview && (
      <div className="preview-panel flex flex-1 flex-col overflow-hidden">
        {preview}
      </div>
    )}
    <div
      className={cn(
        "mt-auto rounded-[calc(var(--radius-xl)-4px)] transition-colors duration-150 has-[[data-slot=item-card-link]:hover]:bg-background/60",
        !video && !preview && "preview-panel"
      )}
    >
      <Link
        {...docsLink(item.name)}
        data-slot="item-card-link"
        className="group/link focus-visible:ring-ring/50 flex items-center justify-between gap-4 rounded-[inherit] px-3 py-3 outline-none focus-visible:ring-[3px] focus-visible:ring-inset"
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
          {!video && !preview && (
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
        <ItemCard key={item.name} item={item} video={item.video} />
      ))}
    </div>
  );
};
