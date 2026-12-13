export const FALLBACK_SITE_ORIGIN = "https://transition-kit.space" as const;

const getBaseUrl = () => {
  if (process.env.NODE_ENV !== "production") {
    return "http://localhost:3000";
  }

  return process.env.SITE_URL ?? FALLBACK_SITE_ORIGIN;
};

const baseUrl = getBaseUrl();

export const SITE = {
  AUTHOR: {
    NAME: "Abdullah Mukadam",
    TWITTER: "@shadcnlabs",
  },
  DESCRIPTION: {
    LONG: "Animated React components, theme transitions and page transitions built on React 19.3's <ViewTransition>. 29 shadcn components plus 19 dark mode and 18 route transition styles, installed with the shadcn CLI. No animation library.",
    SHORT: "Animated React components and view transitions for shadcn",
  },
  KEYWORDS: [
    "react view transitions",
    "react viewtransition",
    "view transition api",
    "addTransitionType",
    "react 19.3",
    "shadcn",
    "shadcn registry",
    "shadcn components",
    "shadcn animated components",
    "animated react components",
    "react animation",
    "react page transitions",
    "page transitions",
    "theme transition",
    "dark mode transition",
    "dark mode toggle",
    "theme toggle",
    "animated tabs",
    "morphing modal",
    "dynamic island react",
    "tailwindcss",
    "framer motion alternative",
    "motion alternative",
  ] as const,
  NAME: "transition-kit",
  OG_IMAGE: `${baseUrl}/og-image.jpg`,
  /** Base URL of the built registry items: `${REGISTRY}/<name>.json`. */
  REGISTRY: `${baseUrl}/r`,
  /** `shadcn registry add` value that maps `@transition-kit/<name>` to this site. */
  REGISTRY_NAMESPACE: `@transition-kit=${baseUrl}/r/{name}.json`,
  URL: baseUrl,
};

export const META_THEME_COLORS = {
  dark: "#171612",
  light: "#f5f4ef",
};

export const UTM_PARAMS = {
  utm_source: new URL(baseUrl).hostname,
};
