import { GITHUB, LINK } from "@/constants/links";
import { ROUTES } from "@/constants/routes";
import { SITE } from "@/constants/site";
import { PLANS, PRO_SALES_OPEN } from "@/lib/plans";

const AUTHOR = {
  "@type": "Person",
  name: SITE.AUTHOR.NAME,
  url: LINK.PORTFOLIO,
} as const;

const PUBLISHER = {
  "@type": "Organization",
  logo: `${SITE.URL}/android-chrome-512x512.png`,
  name: "Shadcn Labs",
  sameAs: [LINK.X_SHADCN_LABS, `https://github.com/${GITHUB.org}`],
  url: LINK.SHADCN_LABS,
} as const;

const JsonLdScript = ({ data }: { data: Record<string, unknown> }) => (
  <script
    dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    type="application/ld+json"
  />
);

export const WebsiteJsonLd = () => (
  <JsonLdScript
    data={{
      "@context": "https://schema.org",
      "@type": "WebSite",
      description: SITE.DESCRIPTION.LONG,
      inLanguage: "en-US",
      name: SITE.NAME,
      publisher: PUBLISHER,
      url: SITE.URL,
    }}
  />
);

export const SoftwareSourceCodeJsonLd = () => (
  <JsonLdScript
    data={{
      "@context": "https://schema.org",
      "@type": "SoftwareSourceCode",
      applicationCategory: "DeveloperApplication",
      author: AUTHOR,
      codeRepository: LINK.GITHUB,
      description: SITE.DESCRIPTION.LONG,
      isAccessibleForFree: true,
      keywords: SITE.KEYWORDS,
      license: LINK.LICENSE,
      maintainer: PUBLISHER,
      name: SITE.NAME,
      offers: [
        {
          "@type": "Offer",
          availability: "https://schema.org/InStock",
          name: "Free",
          price: "0",
          priceCurrency: "USD",
        },
        ...(PRO_SALES_OPEN ? PLANS : [])
          .filter((plan) => plan.slug !== "team")
          .map((plan) => ({
            "@type": "Offer",
            availability: "https://schema.org/InStock",
            name: `${SITE.NAME} ${plan.name}`,
            price: plan.price.replace("$", ""),
            priceCurrency: "USD",
            url: `${SITE.URL}${ROUTES.PRICING}`,
          })),
      ],
      programmingLanguage: ["TypeScript", "CSS"],
      publisher: PUBLISHER,
      runtimePlatform: "React 19.3",
      softwareRequirements: ["React 19.3", "Motion 12"],
      url: SITE.URL,
    }}
  />
);

export const OrganizationJsonLd = () => (
  <JsonLdScript data={{ "@context": "https://schema.org", ...PUBLISHER }} />
);

export const BreadcrumbJsonLd = ({
  items,
}: {
  items: { name: string; path: string }[];
}) => (
  <JsonLdScript
    data={{
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: items.map((item, index) => ({
        "@type": "ListItem",
        item: `${SITE.URL}${item.path.startsWith(ROUTES.HOME) ? item.path : `${ROUTES.HOME}${item.path}`}`,
        name: item.name,
        position: index + 1,
      })),
    }}
  />
);

export const BlogPostingJsonLd = ({
  author,
  date,
  description,
  path,
  title,
  updated,
}: {
  author: string;
  date: string;
  description?: string;
  path: string;
  title: string;
  updated?: string;
}) => (
  <JsonLdScript
    data={{
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      author: { "@type": "Person", name: author, url: LINK.PORTFOLIO },
      dateModified: updated ?? date,
      datePublished: date,
      description,
      headline: title,
      image: SITE.OG_IMAGE,
      inLanguage: "en-US",
      mainEntityOfPage: `${SITE.URL}${path}`,
      publisher: PUBLISHER,
      url: `${SITE.URL}${path}`,
    }}
  />
);

export const TechArticleJsonLd = ({
  description,
  path,
  title,
}: {
  description?: string;
  path: string;
  title: string;
}) => (
  <JsonLdScript
    data={{
      "@context": "https://schema.org",
      "@type": "TechArticle",
      author: AUTHOR,
      description,
      headline: title,
      image: SITE.OG_IMAGE,
      inLanguage: "en-US",
      isPartOf: { "@type": "WebSite", name: SITE.NAME, url: SITE.URL },
      mainEntityOfPage: `${SITE.URL}${path}`,
      publisher: PUBLISHER,
      url: `${SITE.URL}${path}`,
    }}
  />
);

export const JsonLdScripts = () => (
  <>
    <WebsiteJsonLd />
    <SoftwareSourceCodeJsonLd />
    <OrganizationJsonLd />
  </>
);

export const FaqJsonLd = ({
  faqs,
}: {
  faqs: readonly { answer: string; question: string }[];
}) => (
  <JsonLdScript
    data={{
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
        name: faq.question,
      })),
    }}
  />
);
