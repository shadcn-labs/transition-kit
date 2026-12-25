import { ROUTES } from "@/constants/routes";
import { SITE } from "@/constants/site";
import { getBlogPosts } from "@/lib/blog";
import { PRO_SALES_OPEN } from "@/lib/plans";
import { source } from "@/lib/source";
import { TEMPLATES } from "@/lib/templates";

/**
 * `lastModified` is set only where the real date is known (blog frontmatter).
 * A request-time date tells Google that `lastmod` means nothing on this site,
 * and Google ignores `changefreq` and `priority`, so neither is emitted.
 */
interface SitemapEntry {
  lastModified?: Date;
  url: string;
}

export const sitemap = (): SitemapEntry[] => {
  const staticPages: SitemapEntry[] = [
    ROUTES.HOME,
    ROUTES.SPONSOR,
    ROUTES.INTERACTIONS,
    ROUTES.COMPONENTS,
    ROUTES.TRANSITIONS,
    ROUTES.TEMPLATES,
    ...TEMPLATES.map(({ href }) => href),
    ...(PRO_SALES_OPEN ? [ROUTES.PRICING] : []),
    ROUTES.LICENSE,
    ROUTES.TERMS,
    ...(PRO_SALES_OPEN ? [ROUTES.REFUNDS] : []),
    ROUTES.PRIVACY,
  ].map((path) => ({
    url: path === ROUTES.HOME ? SITE.URL : `${SITE.URL}${path}`,
  }));

  const docPages: SitemapEntry[] = source.getPages().map((page) => ({
    url: `${SITE.URL}${page.url}`,
  }));

  const posts = getBlogPosts();
  const blogPages: SitemapEntry[] = [
    {
      lastModified: posts[0] ? new Date(posts[0].data.date) : undefined,
      url: `${SITE.URL}${ROUTES.BLOG}`,
    },
    ...posts.map(
      (post): SitemapEntry => ({
        lastModified: new Date(post.data.updated ?? post.data.date),
        url: `${SITE.URL}${post.url}`,
      })
    ),
  ];

  return [...staticPages, ...blogPages, ...docPages];
};

const escapeXml = (value: string) =>
  value.replaceAll(/[<>&'"]/g, (character) => {
    switch (character) {
      case "<": {
        return "&lt;";
      }
      case ">": {
        return "&gt;";
      }
      case "&": {
        return "&amp;";
      }
      case "'": {
        return "&apos;";
      }
      default: {
        return "&quot;";
      }
    }
  });

export const GET = () => {
  const entries = sitemap()
    .map(
      (entry) => `<url>
<loc>${escapeXml(entry.url)}</loc>${
        entry.lastModified
          ? `\n<lastmod>${entry.lastModified.toISOString()}</lastmod>`
          : ""
      }
</url>`
    )
    .join("\n");

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`,
    {
      headers: {
        "Cache-Control": "public, max-age=0, must-revalidate",
        "Content-Type": "application/xml",
      },
    }
  );
};
