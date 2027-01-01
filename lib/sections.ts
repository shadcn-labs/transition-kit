import { ROUTES } from "../constants/routes";
import { getItem, items } from "../registry/items";
import { PRO_CATALOG } from "../registry/pro-catalog";
import { docsUrlForItem, isTemplate } from "./docs";
import { PRO_SALES_OPEN } from "./plans";

export type SiteSectionId = "interactions" | "components" | "transitions";

export interface SiteSectionItem {
  name: string;
  title: string;
  category: string;
  url: string;
}

/** Driven by a gesture, such as a drag or a scroll. Everything else is a component. */
const INTERACTION_CATEGORIES: Record<string, string> = {
  "motion/archive-flight": "Scroll",
  "motion/cloth-trail": "Scroll",
  "motion/depth-field": "Scroll",
  "motion/domino-run": "Scroll",
  "motion/flip-billboard": "Drag",
  "motion/fogged-glass": "Drag",
  "motion/lift-doors": "Scroll",
  "motion/light-table": "Drag",
  "motion/logo-stamps": "Scroll",
  "motion/map-fold": "Drag",
  "motion/nightfall": "Scroll",
  "motion/page-fold": "Drag",
  "motion/parallax-carousel": "Drag",
  "motion/patch-bay": "Drag",
  "motion/record-crate": "Drag",
  "motion/sheet-pile": "Scroll",
  "motion/slide-reel": "Drag",
  "motion/slipstream": "Scroll",
  "motion/warp-grid": "Drag",
  "motion/work-spiral": "Scroll",
};

const COMPONENT_CATEGORIES: Record<string, string> = {
  "motion/accordion": "Lists",
  "motion/app-directory": "Overlays",
  "motion/attachments": "Inputs",
  "motion/button-3d": "Buttons",
  "motion/concertina-menu": "Navigation",
  "motion/courier-route": "Inputs",
  "motion/customer-stories": "Lists",
  "motion/elastic-slider": "Inputs",
  "motion/elbow-room": "Text",
  "motion/hold-button": "Buttons",
  "motion/melt-text": "Text",
  "motion/morphing-popover": "Overlays",
  "motion/notification-center": "Overlays",
  "motion/peel-pricing": "Data",
  "motion/prompt-composer": "Inputs",
  "motion/prompt-input": "Inputs",
  "motion/range-caliper": "Data",
  "motion/rip-open": "Overlays",
  "motion/search-modal": "Overlays",
  "motion/select": "Inputs",
  "motion/snowed-in": "Data",
  "motion/spec-scan": "Data",
  "motion/swing-list": "Navigation",
  "motion/symbiote-text": "Text",
  "motion/token-tiles": "Agents",
  "motion/traffic-globe": "Data",
  "motion/trust-line": "Agents",
  "motion/zipper-loader": "Data",
  "theme-mode-switch": "Theme",
  "theme-toggle-button": "Theme",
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
  const item =
    getItem(name) ??
    (PRO_SALES_OPEN
      ? PRO_CATALOG.find((entry) => entry.name === name)
      : undefined);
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
export const COMPONENTS: SiteSectionItem[] = [
  ...items.map(({ name }) => name).filter(isComponent),
  ...PRO_CATALOG.map(({ name }) => name).filter(
    (name) => name in COMPONENT_CATEGORIES && !getItem(name)
  ),
]
  .filter((name) => !(name in INTERACTION_CATEGORIES))
  .map((name) => toSectionItem(name, COMPONENT_CATEGORIES[name] ?? "Other"))
  .filter((item): item is SiteSectionItem => item !== null)
  .toSorted(byTitle);

export const TRANSITION_HUBS = [
  { title: "Theme Transitions", url: ROUTES.DOCS_THEME },
  { title: "Page Transitions", url: ROUTES.DOCS_PAGE },
];

/** Docs pages of the free templates. */
export const TEMPLATE_DOCS = items
  .filter(({ name }) => isTemplate(name))
  .map(({ name, title }) => ({ name: title, url: docsUrlForItem(name) }))
  .toSorted((a, b) => a.name.localeCompare(b.name));

export const SITE_SECTIONS = [
  {
    description:
      "Pieces you drag and scroll: a parallax carousel, a patch bay, a photo flight and a nightfall scene.",
    docs: INTERACTIONS.map((item) => item.url),
    href: ROUTES.INTERACTIONS,
    id: "interactions",
    label: "Interactions",
  },
  {
    description:
      "Larger pieces for real products: selects, popovers, buttons, sliders, grids and prompt boxes.",
    docs: COMPONENTS.map((item) => item.url),
    href: ROUTES.COMPONENTS,
    id: "components",
    label: "Components",
  },
  {
    description:
      "Light to dark with a reveal or wipe, and route changes that fade, blur or close like an iris.",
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
  {
    label: "Templates",
    pages: [{ name: "Overview", url: ROUTES.DOCS_TEMPLATES }, ...TEMPLATE_DOCS],
  },
];
