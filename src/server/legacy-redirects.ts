import { ROUTES } from "@/constants/routes";
import { TEMPLATES as LIVE_TEMPLATES } from "@/lib/templates";

/**
 * Old docs URLs that Google still shows. Each one gets a 301 to the page that
 * replaced it, or to the closest index when the component was removed:
 *
 * - `/transition/<slug>` and `/templates/<slug>`: the site before the docs.
 *   Slugs in `lib/templates.ts` are today's templates and stay put.
 * - `/docs/theme/<slug>`, `/docs/components/{theme,page,ui}/<slug>`: older docs folders.
 * - `/docs/components/<slug>`: View Transition UI components, rebuilt in
 *   Motion (`/docs/motion/<slug>`) or removed on 2026-12-17.
 * - Removed theme and page styles: their transition's overview.
 * - Removed Motion components (`REMOVED_MOTION`): the Motion index.
 */

const THEME = ROUTES.DOCS_THEME;
const PAGE = ROUTES.DOCS_PAGE;
const MOTION = ROUTES.DOCS_MOTION;
const COMPONENTS = ROUTES.DOCS_COMPONENTS;
const TOGGLE_BUTTON = `${COMPONENTS}/theme-toggle-button`;
const MODE_SWITCH = `${COMPONENTS}/theme-mode-switch`;

/** Theme controls that were renamed or merged into today's two. */
// Maps, not object literals, so slugs like `constructor` don't match inherited keys.
const THEME_CONTROLS = new Map<string, string>([
  ["animated-theme-toggler", TOGGLE_BUTTON],
  ["theme-morph-button", TOGGLE_BUTTON],
  ["theme-switcher", MODE_SWITCH],
  ["theme-toggle-switch", MODE_SWITCH],
]);

const TEMPLATES = new Map<string, string>([["theme-toggles", TOGGLE_BUTTON]]);

const REMOVED_DOCS = new Set(["browser-support", "edge-cases"]);

/**
 * Motion components that were removed. Listed by name, so an unknown or
 * temporarily hidden `/docs/motion/<slug>` (a Pro page while sales are closed)
 * still returns 404 instead of a permanent redirect.
 */
const REMOVED_MOTION = new Set([
  "bloom-menu",
  "expandable-tabs",
  "filter-grid",
  "flurry-card",
  "kanban-board",
  "magnetic-button",
  "magnify-dock",
  "pull-to-refresh",
  "snap-sheet",
  "sortable-list",
  "swipe-actions",
  "swipe-deck",
  "tilt-card",
  "wheel-picker",
]);

/** Whether `path` (no trailing slash) is a docs page today. */
export type DocExists = (path: string) => boolean;

const firstExisting = (
  exists: DocExists,
  candidates: (string | undefined)[],
  fallback: string
) =>
  candidates.find(
    (candidate): candidate is string =>
      candidate !== undefined && exists(candidate)
  ) ?? fallback;

const themeTarget = (exists: DocExists, slug?: string) =>
  (slug && THEME_CONTROLS.get(slug)) ||
  firstExisting(
    exists,
    [slug && `${THEME}/${slug}`, slug && `${COMPONENTS}/${slug}`],
    THEME
  );

const pageTarget = (exists: DocExists, slug?: string) =>
  firstExisting(exists, [slug && `${PAGE}/${slug}`], PAGE);

const componentTarget = (exists: DocExists, slug?: string) =>
  (slug && THEME_CONTROLS.get(slug)) ||
  firstExisting(
    exists,
    [slug && `${MOTION}/${slug}`, slug && `${COMPONENTS}/${slug}`],
    MOTION
  );

const docsTarget = (
  exists: DocExists,
  [section, group, slug, ...rest]: string[]
): string | undefined => {
  if (section === "theme") {
    return themeTarget(exists, group);
  }
  if (section === "motion" && group && REMOVED_MOTION.has(group)) {
    return MOTION;
  }
  if (REMOVED_DOCS.has(section) && !group) {
    return ROUTES.DOCS;
  }
  if (section !== "components" || !group) {
    return undefined;
  }
  switch (group) {
    case "theme": {
      return themeTarget(exists, slug);
    }
    case "theme-transition": {
      return THEME;
    }
    case "page": {
      return pageTarget(exists, slug);
    }
    case "page-transition": {
      return PAGE;
    }
    case "ui": {
      return componentTarget(exists, slug);
    }
    default: {
      return slug || rest.length ? undefined : componentTarget(exists, group);
    }
  }
};

/**
 * Where an old URL now lives, or `undefined` when `pathname` is current (or
 * not a URL this site ever had). `exists` is only called for `/docs` paths.
 */
export const legacyRedirectTarget = (
  pathname: string,
  exists: DocExists
): string | undefined => {
  if (pathname.endsWith(".md") || pathname.endsWith(".mdx")) {
    return undefined;
  }

  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const [first, ...segments] = path.split("/").filter(Boolean);

  let target: string | undefined;
  if (first === "transition") {
    const [slug] = segments;
    target = slug
      ? (THEME_CONTROLS.get(slug) ??
        firstExisting(
          exists,
          [`${THEME}/${slug}`, `${PAGE}/${slug}`, `${MOTION}/${slug}`],
          COMPONENTS
        ))
      : COMPONENTS;
  } else if (first === "templates" && segments.length) {
    const [slug] = segments;
    target = LIVE_TEMPLATES.some((template) => template.slug === slug)
      ? undefined
      : (slug && TEMPLATES.get(slug)) || COMPONENTS;
  } else if (first === "docs" && segments.length && !exists(path)) {
    target = docsTarget(exists, segments);
  }

  return target === path ? undefined : target;
};
