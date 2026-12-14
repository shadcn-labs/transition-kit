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
    LONG: "Animated React components for shadcn/ui, in two libraries: View Transition components, theme transitions and page transitions built on React 19.3's <ViewTransition>, and a Motion component library built with Motion (formerly Framer Motion). Installed with the shadcn CLI.",
    SHORT: "Animated React components for shadcn: View Transitions and Motion",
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
    "motion components",
    "framer motion components",
    "shadcn motion",
    "motion.dev",
    "react spring animation",
    "motion react components",
    "framer motion shadcn",
    "magnetic button",
    "tilt card",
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
  dark: "#09090b",
  light: "#ffffff",
};

export const UTM_PARAMS = {
  utm_source: new URL(baseUrl).hostname,
};
