"use client";

import { Link } from "@tanstack/react-router";
import { ArrowUpRightIcon } from "lucide-react";

import { docsSplatForItem } from "@/lib/docs";
import { TEMPLATES } from "@/lib/templates";
import type { Template } from "@/lib/templates";

const Cover = ({ template }: { template: Template }) => (
  <img
    src={`/images/templates/previews/${template.slug}.webp`}
    alt={`Home page of the ${template.title} template`}
    width={960}
    height={3000}
    className="size-full object-cover object-top"
  />
);

/** The top of a template's home page, linking to its live preview. */
export const TemplatePreview = ({ name }: { name: string }) => {
  const template = TEMPLATES.find((entry) => entry.name === name);
  if (!template) {
    return null;
  }
  return (
    <Link
      to="/templates/$slug/$"
      params={{ slug: template.slug }}
      data-slot="template-preview"
      className="preview-shell group not-prose focus-visible:ring-ring/50 mt-6 flex flex-col outline-none focus-visible:ring-[3px]"
    >
      <div className="preview-panel aspect-[16/10] overflow-hidden">
        <Cover template={template} />
      </div>
      <span className="text-foreground flex items-center justify-between gap-4 px-3 py-3 text-sm font-medium">
        Open the live preview
        <ArrowUpRightIcon
          aria-hidden
          className="text-muted-foreground size-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        />
      </span>
    </Link>
  );
};

/** Every template, linking to its docs page. */
export const TemplateGrid = () => (
  <div
    className="not-prose mt-6 grid gap-4 sm:grid-cols-2"
    data-slot="template-grid"
  >
    {TEMPLATES.filter(({ price }) => price === null).map((template) => (
      <Link
        key={template.name}
        to="/docs/$"
        params={{ _splat: docsSplatForItem(template.name) }}
        viewTransition={{ types: ["nav-forward"] }}
        className="preview-shell focus-visible:ring-ring/50 flex min-w-0 flex-col outline-none focus-visible:ring-[3px]"
      >
        <div className="preview-panel aspect-[16/11] overflow-hidden">
          <Cover template={template} />
        </div>
        <span className="text-foreground flex items-center gap-2 px-3 py-3 text-sm font-medium">
          {template.title}
          <span className="text-muted-foreground font-normal">
            {template.category}
          </span>
        </span>
      </Link>
    ))}
  </div>
);
