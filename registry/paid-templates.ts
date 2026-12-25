import type { ProCatalogItem } from "./pro-catalog";

/** Sold one by one with a one-time payment. A Pro plan doesn't include them. */
export interface PaidTemplate extends ProCatalogItem {
  /** Environment variable holding the Dodo product id. */
  env: string;
  /** In US dollars. Run `pnpm dodo:setup` after changing it. */
  price: number;
}

export const PAID_TEMPLATES: PaidTemplate[] = [
  {
    description:
      "A one-page site for an architecture studio. Photos begin as ink drawings and are built from the ground up as you scroll, a lens shows the drawing under the cursor, and visitors drag the sun to move a house's shadows.",
    env: "DODO_PRODUCT_TEMPLATE_ARCHITECTURE_STUDIO",
    name: "templates/architecture-studio",
    price: 49,
    title: "Architecture Studio",
  },
];

export const findPaidTemplate = (name: unknown) =>
  PAID_TEMPLATES.find((template) => template.name === name);
