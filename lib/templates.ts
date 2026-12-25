import { ROUTES } from "../constants/routes";
import { items } from "../registry/items";
import { PAID_TEMPLATES } from "../registry/paid-templates";
import { isTemplate } from "./docs";
import { PRO_SALES_OPEN } from "./plans";

export interface Template {
  category: string;
  description: string;
  href: string;
  name: string;
  /** In US dollars; null when free. */
  price: number | null;
  slug: string;
  title: string;
}

const CATEGORIES: Record<string, string> = {
  "templates/architecture-studio": "Agency",
  "templates/portfolio": "Photography",
};

const toTemplate = ({
  description,
  name,
  price = null,
  title,
}: {
  description: string;
  name: string;
  price?: number | null;
  title: string;
}): Template => {
  const slug = name.slice("templates/".length);
  return {
    category: CATEGORIES[name] ?? "Landing",
    description,
    href: `${ROUTES.TEMPLATES}/${slug}`,
    name,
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
