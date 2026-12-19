import { ROUTES } from "@/constants/routes";
import { SITE } from "@/constants/site";
import { getBlogPosts } from "@/lib/blog";
import { PRO_SALES_OPEN } from "@/lib/plans";
import { source } from "@/lib/source";

interface SitemapEntry {
  changeFrequency: "monthly" | "weekly";
  lastModified: Date;
  priority: number;
  url: string;
}

export const sitemap = (): SitemapEntry[] => {
  const staticPages: SitemapEntry[] = [
    {
      changeFrequency: "monthly",
      lastModified: new Date(),
      priority: 1,
      url: SITE.URL,
    },
    {
      changeFrequency: "monthly",
      lastModified: new Date(),
      priority: 0.5,
      url: `${SITE.URL}${ROUTES.SPONSOR}`,
    },
    ...[ROUTES.INTERACTIONS, ROUTES.COMPONENTS, ROUTES.TRANSITIONS].map(
      (path) => ({
        changeFrequency: "weekly" as const,
        lastModified: new Date(),
        priority: 0.9,
        url: `${SITE.URL}${path}`,
      })
    ),
    ...(PRO_SALES_OPEN
      ? [
          {
            changeFrequency: "monthly" as const,
            lastModified: new Date(),
            priority: 0.7,
            url: `${SITE.URL}${ROUTES.PRICING}`,
          },
        ]
      : []),
    {
      changeFrequency: "monthly",
      lastModified: new Date(),
      priority: 0.3,
      url: `${SITE.URL}${ROUTES.LICENSE}`,
    },
    {
      changeFrequency: "monthly",
      lastModified: new Date(),
      priority: 0.2,
      url: `${SITE.URL}${ROUTES.TERMS}`,
    },
    ...(PRO_SALES_OPEN
      ? [
          {
            changeFrequency: "monthly" as const,
            lastModified: new Date(),
            priority: 0.2,
            url: `${SITE.URL}${ROUTES.REFUNDS}`,
          },
        ]
      : []),
    {
      changeFrequency: "monthly",
      lastModified: new Date(),
      priority: 0.2,
      url: `${SITE.URL}${ROUTES.PRIVACY}`,
    },
  ];

  const docPages: SitemapEntry[] = source.getPages().map((page) => ({
    changeFrequency: "weekly",
    lastModified: new Date(),
    priority: page.url === ROUTES.DOCS ? 0.9 : 0.8,
    url: `${SITE.URL}${page.url}`,
  }));

  const posts = getBlogPosts();
  const blogPages: SitemapEntry[] = [
    {
      changeFrequency: "weekly",
      lastModified: posts[0] ? new Date(posts[0].data.date) : new Date(),
      priority: 0.7,
      url: `${SITE.URL}${ROUTES.BLOG}`,
    },
    ...posts.map(
      (post): SitemapEntry => ({
        changeFrequency: "monthly",
        lastModified: new Date(post.data.updated ?? post.data.date),
        priority: 0.8,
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
<loc>${escapeXml(entry.url)}</loc>
<lastmod>${entry.lastModified.toISOString()}</lastmod>
<changefreq>${entry.changeFrequency}</changefreq>
<priority>${entry.priority}</priority>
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
