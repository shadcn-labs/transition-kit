import { ROUTES } from "../constants/routes";
import { getItem, items } from "../registry/items";
import { docsUrlForItem } from "./docs";

export type SiteSectionId = "interactions" | "components" | "transitions";

export interface SiteSectionItem {
  name: string;
  title: string;
  category: string;
  url: string;
}

const INTERACTION_CATEGORIES: Record<string, string> = {
  "motion/button-3d": "Buttons",
  "motion/elastic-slider": "Controls",
  "motion/expandable-tabs": "Controls",
  "motion/hold-button": "Buttons",
  "motion/parallax-carousel": "Media",
  "theme-mode-switch": "Theme",
  "theme-toggle-button": "Theme",
};

const COMPONENT_CATEGORIES: Record<string, string> = {
  "motion/accordion": "Lists",
  "motion/attachments": "Inputs",
  "motion/filter-grid": "Lists",
  "motion/morphing-popover": "Overlays",
  "motion/notification-center": "Overlays",
  "motion/prompt-composer": "Inputs",
  "motion/prompt-input": "Inputs",
  "motion/search-modal": "Overlays",
  "motion/select": "Inputs",
};

const isComponent = (name: string) => {
  const item = getItem(name);
  return (
    item?.kind === "component" &&
    (item.group === "ui" || item.group === "motion")
  );
};

const toSectionItem = (
  name: string,
  category: string
): SiteSectionItem | null => {
  const item = getItem(name);
  if (!item) {
    return null;
  }
  return {
    category,
    name,
    title: item.title,
    url: docsUrlForItem(name),
  };
};

const byTitle = (a: SiteSectionItem, b: SiteSectionItem) =>
  a.title.localeCompare(b.title);

export const INTERACTIONS: SiteSectionItem[] = Object.entries(
  INTERACTION_CATEGORIES
)
  .map(([name, category]) => toSectionItem(name, category))
  .filter((item): item is SiteSectionItem => item !== null)
  .toSorted(byTitle);

/** Every UI and Motion component that isn't an interaction. */
export const COMPONENTS: SiteSectionItem[] = items
  .filter(
    (item) => isComponent(item.name) && !(item.name in INTERACTION_CATEGORIES)
  )
  .map((item) =>
    toSectionItem(item.name, COMPONENT_CATEGORIES[item.name] ?? "Other")
  )
  .filter((item): item is SiteSectionItem => item !== null)
  .toSorted(byTitle);

export const TRANSITION_HUBS = [
  { title: "Theme Transitions", url: ROUTES.DOCS_THEME },
  { title: "Page Transitions", url: ROUTES.DOCS_PAGE },
];

export const SITE_SECTIONS = [
  {
    description:
      "Small, self-contained moments: buttons, sliders, tabs and switches that reward every click.",
    docs: INTERACTIONS.map((item) => item.url),
    href: ROUTES.INTERACTIONS,
    id: "interactions",
    label: "Interactions",
  },
  {
    description:
      "Larger pieces for real products: popovers, selects, accordions, grids and prompt boxes.",
    docs: COMPONENTS.map((item) => item.url),
    href: ROUTES.COMPONENTS,
    id: "components",
    label: "Components",
  },
  {
    description:
      "Light to dark with a reveal or wipe, and route changes that slide, fold or flip.",
    docs: [ROUTES.DOCS_THEME, ROUTES.DOCS_PAGE],
    href: ROUTES.TRANSITIONS,
    id: "transitions",
    label: "Transitions",
  },
] as const satisfies readonly {
  description: string;
  docs: string[];
  href: string;
  id: SiteSectionId;
  label: string;
}[];

/** Sidebar groups for the docs: every item page, by section. */
export const DOCS_NAV_GROUPS = [
  {
    label: "Interactions",
    pages: INTERACTIONS.map(({ title, url }) => ({ name: title, url })),
  },
  {
    label: "Components",
    pages: COMPONENTS.map(({ title, url }) => ({ name: title, url })),
  },
  {
    label: "Transitions",
    pages: TRANSITION_HUBS.map(({ title, url }) => ({ name: title, url })),
  },
];
