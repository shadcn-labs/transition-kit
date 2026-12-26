import type { ProCatalogItem } from "./pro-catalog";

/** Sold one by one with a one-time payment. A Pro plan doesn't include them. */
export interface PaidTemplate extends ProCatalogItem {
  /** Environment variable holding the Dodo product id. */
  env: string;
  /** Pages after the home page, as paths under the template. */
  pages: { path: string; title: string }[];
  /** In US dollars. Run `pnpm dodo:setup` after changing it. */
  price: number;
}

export const PAID_TEMPLATES: PaidTemplate[] = [];

export const findPaidTemplate = (name: unknown) =>
  PAID_TEMPLATES.find((template) => template.name === name);
