import geistLatin from "@fontsource-variable/geist/files/geist-latin-wght-normal.woff2?url";
import {
  createRootRoute,
  HeadContent,
  isNotFound,
  Outlet,
  Scripts,
  useLocation,
} from "@tanstack/react-router";
import { SoundProvider } from "@web-kits/audio/react";

import { DeferredToaster } from "@/components/deferred-toaster";
import { NotFound } from "@/components/not-found";
import { ROUTES } from "@/constants/routes";
import { META_THEME_COLORS } from "@/constants/site";
import "@/lib/fonts";
import { cn } from "@/lib/utils";
import { items } from "@/registry/items";
import {
  ThemeTransitionProvider,
  ThemeTransitionScript,
} from "@/registry/theme/theme-transition";
import { JsonLdScripts } from "@/seo/json-ld";
import { baseMetadata, notFoundMetadata } from "@/seo/metadata";

import "@/styles/globals.css";

// Every core, component and style stylesheet, so new registry CSS works without edits.
import.meta.glob(
  ["/registry/*/*.css", "/registry/*/styles/*.css", "/registry/pro/ui/*.css"],
  { eager: true }
);

const THEME_STYLE_PREFIX = `${ROUTES.DOCS_COMPONENTS}/theme-transition/`;

/**
 * On a theme style page, the whole site toggles with that style. Everywhere
 * else it uses the default.
 */
const themeTransitionForPathname = (pathname: string) => {
  const slug = pathname.startsWith(THEME_STYLE_PREFIX)
    ? pathname
        .slice(THEME_STYLE_PREFIX.length)
        .split("/")[0]
        .replace(/\.md$/, "")
    : "";
  const known = items.some(
    (item) => item.kind === "style" && item.name === `theme/${slug}`
  );
  return known ? slug : "gif-michael-jackson";
};

const RootDocument = () => {
  const pathname = useLocation({ select: (location) => location.pathname });
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
        <ThemeTransitionScript />
        <JsonLdScripts />
        <meta name="theme-color" content={META_THEME_COLORS.light} />
        <script
          // oxlint-disable-next-line react/no-danger -- sets the browser chrome color before hydration
          dangerouslySetInnerHTML={{
            __html: `try { if (document.documentElement.classList.contains('dark')) { document.querySelector('meta[name="theme-color"]').setAttribute('content', '${META_THEME_COLORS.dark}') } } catch {}`,
          }}
        />
      </head>
      <body
        className={cn(
          "text-foreground group/body overscroll-none font-sans antialiased [--footer-height:--spacing(14)] [--header-height:--spacing(14)] xl:[--footer-height:--spacing(24)]"
        )}
      >
        <SoundProvider>
          <ThemeTransitionProvider
            transition={themeTransitionForPathname(pathname)}
          >
            <Outlet />
            <DeferredToaster />
          </ThemeTransitionProvider>
        </SoundProvider>
        <Scripts />
      </body>
    </html>
  );
};

export const Route = createRootRoute({
  component: RootDocument,
  head: ({ matches }) => {
    // A missing page keeps the 404 status; give it its own title and noindex
    // instead of the homepage's head. `_notFound` marks a URL no route
    // matched, and a loader's notFound() sets `error`.
    const missing = matches.some(
      (match) => match._notFound || isNotFound(match.error)
    );
    const head = missing ? notFoundMetadata : baseMetadata;
    return {
      ...head,
      links: [
        {
          as: "font",
          crossOrigin: "anonymous",
          href: geistLatin,
          rel: "preload",
          type: "font/woff2",
        },
        ...(head.links ?? []),
      ],
    };
  },
  notFoundComponent: NotFound,
});
