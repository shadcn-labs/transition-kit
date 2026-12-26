"use client";

import { Link } from "@tanstack/react-router";
import { ArrowUpRightIcon } from "lucide-react";

import { formatUsd } from "@/lib/plans";
import type { Template } from "@/lib/templates";

export const TemplateCard = ({ template }: { template: Template }) => (
  <article className="preview-shell flex min-w-0 flex-col">
    <Link
      to="/templates/$slug/$"
      params={{ slug: template.slug }}
      className="group focus-visible:ring-ring/50 rounded-[inherit] outline-none focus-visible:ring-[3px]"
    >
      <div className="preview-panel @container relative aspect-4/3 overflow-hidden">
        <img
          src={`/images/templates/previews/${template.slug}.webp`}
          alt={`${template.title} template`}
          loading="lazy"
          className="absolute inset-x-0 top-0 w-full transition-transform duration-[6s] ease-in-out group-hover:-translate-y-[calc(100%-75cqw)] group-focus-visible:-translate-y-[calc(100%-75cqw)] motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 motion-reduce:group-focus-visible:translate-y-0"
        />
      </div>
      <div className="flex items-center justify-between gap-4 px-3 py-3 text-sm">
        <h2 className="flex min-w-0 items-center gap-2 font-medium">
          <span className="truncate">{template.title}</span>
          <span className="text-muted-foreground font-normal">
            {template.category}
          </span>
        </h2>
        <span className="flex shrink-0 items-center gap-2 font-medium tabular-nums">
          {template.price === null ? "Free" : formatUsd(template.price)}
          <ArrowUpRightIcon
            aria-hidden
            className="text-muted-foreground size-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </span>
      </div>
    </Link>
  </article>
);
