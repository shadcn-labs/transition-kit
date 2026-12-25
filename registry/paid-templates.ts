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

export const PAID_TEMPLATES: PaidTemplate[] = [
  {
    description:
      "An architecture studio's site with home, projects, project, studio, services and contact pages. Photos begin as ink drawings, plans tilt up into models and come apart as you scroll, and visitors move the sun, estimate a build and sketch their own rooms.",
    env: "DODO_PRODUCT_TEMPLATE_ARCHITECTURE_STUDIO",
    name: "templates/architecture-studio",
    pages: [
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
    price: 49,
    title: "Architecture Studio",
  },
  {
    description:
      "A designer's portfolio printed as a newspaper, with home, work, story, about and contact pages. A press rolls across the page and prints it, photos turn from dots to colour, and visitors cut out stories, unfold them, solve a crossword and write a small ad.",
    env: "DODO_PRODUCT_TEMPLATE_FRONT_PAGE",
    name: "templates/front-page",
    pages: [
      { path: "work", title: "Work" },
      { path: "work/pippa", title: "Pippa" },
      { path: "work/saltline", title: "Saltline" },
      { path: "work/hutton", title: "Hutton" },
      { path: "work/kindly", title: "Kindly" },
      { path: "work/hush", title: "Hush" },
      { path: "about", title: "About" },
      { path: "contact", title: "Contact" },
    ],
    price: 49,
    title: "Front Page",
  },
];

export const findPaidTemplate = (name: unknown) =>
  PAID_TEMPLATES.find((template) => template.name === name);
