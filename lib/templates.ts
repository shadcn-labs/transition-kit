import type { ComponentType, ReactNode } from "react";

import { ROUTES } from "../constants/routes";
import { items } from "../registry/items";
import { PAID_TEMPLATES } from "../registry/paid-templates";
import { PROJECTS } from "../registry/templates/dev-portfolio/data";
import { PROJECTS as LINEWORK } from "../registry/templates/linework/data";
import { SERIES } from "../registry/templates/portfolio/data";
import { isTemplate } from "./docs";
import { PRO_SALES_OPEN } from "./plans";

export interface TemplatePage {
  /** Path under `/templates/<slug>`; empty for the template's home page. */
  path: string;
  title: string;
}

/** What a template's demo gets from the preview route. */
export interface TemplatePreviewProps {
  basePath: string;
  link: ComponentType<{
    children?: ReactNode;
    className?: string;
    href: string;
  }>;
  page: string;
}

export interface Template {
  category: string;
  description: string;
  href: string;
  name: string;
  pages: TemplatePage[];
  /** In US dollars; null when free. */
  price: number | null;
  slug: string;
  title: string;
}

const CATEGORIES: Record<string, string> = {
  "templates/architecture-studio": "Agency",
  "templates/dev-portfolio": "Developer",
  "templates/front-page": "Designer",
  "templates/linework": "Developer",
  "templates/portfolio": "Photography",
};

const PAGES: Record<string, TemplatePage[]> = {
  "templates/architecture-studio": [
    { path: "projects", title: "Projects" },
    { path: "projects/gum-court", title: "Gum Court" },
    { path: "projects/board-house", title: "Board House" },
    { path: "projects/villa-sal", title: "Villa Sal" },
    { path: "projects/quiet-hall", title: "Quiet Hall" },
    { path: "projects/north-block", title: "North Block" },
    { path: "studio", title: "Studio" },
    { path: "services", title: "Services" },
    { path: "contact", title: "Contact" },
  ],
  "templates/dev-portfolio": [
    { path: "projects", title: "Projects" },
    ...PROJECTS.map(({ slug, title }) => ({
      path: `projects/${slug}`,
      title,
    })),
    { path: "gallery", title: "Gallery" },
  ],
  "templates/front-page": [
    { path: "work", title: "Work" },
    { path: "work/pippa", title: "Pippa" },
    { path: "work/saltline", title: "Saltline" },
    { path: "work/hutton", title: "Hutton" },
    { path: "work/kindly", title: "Kindly" },
    { path: "work/hush", title: "Hush" },
    { path: "about", title: "About" },
    { path: "contact", title: "Contact" },
  ],
  "templates/linework": [
    { path: "work", title: "Work" },
    ...LINEWORK.map(({ slug, title }) => ({ path: `work/${slug}`, title })),
    { path: "notes", title: "Notes" },
  ],
  "templates/portfolio": [
    { path: "work", title: "Work" },
    ...SERIES.map(({ slug, title }) => ({ path: `work/${slug}`, title })),
    { path: "about", title: "About" },
    { path: "contact", title: "Contact" },
  ],
};

const toTemplate = ({
  description,
  name,
  pages = PAGES[name] ?? [],
  price = null,
  title,
}: {
  description: string;
  name: string;
  pages?: TemplatePage[];
  price?: number | null;
  title: string;
}): Template => {
  const slug = name.slice("templates/".length);
  return {
    category: CATEGORIES[name] ?? "Landing",
    description,
    href: `${ROUTES.TEMPLATES}/${slug}`,
    name,
    pages: [{ path: "", title }, ...pages],
    price,
    slug,
    title,
  };
};

export const TEMPLATES: Template[] = [
  ...items
    .filter(({ name }) => isTemplate(name))
    .map(({ description, name, title }) =>
      toTemplate({ description, name, title })
    ),
  ...(PRO_SALES_OPEN ? PAID_TEMPLATES.map(toTemplate) : []),
];

export const templatePageHref = (template: Template, page: string) =>
  page ? `${template.href}/${page}` : template.href;

export const TEMPLATE_PATHS = TEMPLATES.flatMap((template) =>
  template.pages.map(({ path }) => templatePageHref(template, path))
);
