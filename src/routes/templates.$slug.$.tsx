import {
  Link,
  createFileRoute,
  notFound,
  useParams,
} from "@tanstack/react-router";
import type { ComponentType } from "react";

import { TemplateBar } from "@/components/template-bar";
import { ArchitectureStudioDemo } from "@/examples/templates/architecture-studio-demo";
import { DevPortfolioDemo } from "@/examples/templates/dev-portfolio-demo";
import { FrontPageDemo } from "@/examples/templates/front-page-demo";
import { LineworkDemo } from "@/examples/templates/linework-demo";
import { PortfolioDemo } from "@/examples/templates/portfolio-demo";
import { TEMPLATES, templatePageHref } from "@/lib/templates";
import type { TemplatePreviewProps } from "@/lib/templates";
import { createPageMetadata } from "@/seo/metadata";

const PREVIEWS: Partial<Record<string, ComponentType<TemplatePreviewProps>>> = {
  "architecture-studio": ArchitectureStudioDemo,
  "dev-portfolio": DevPortfolioDemo,
  "front-page": FrontPageDemo,
  linework: LineworkDemo,
  portfolio: PortfolioDemo,
};

/**
 * Bundled with this route instead of `lazy`, which drops the server-rendered
 * page for a moment while its chunk loads. Empty without the Pro source.
 */
const PRO_PREVIEWS = import.meta.glob<
  Record<string, ComponentType<TemplatePreviewProps>>
>("/registry/pro/examples/templates/*-demo.tsx", { eager: true });

const findPreview = (
  slug: string
): ComponentType<TemplatePreviewProps> | undefined => {
  const preview = PREVIEWS[slug];
  if (preview) {
    return preview;
  }
  const module =
    PRO_PREVIEWS[`/registry/pro/examples/templates/${slug}-demo.tsx`];
  return module && Object.values(module)[0];
};

const findPage = (slug: string, path = "") => {
  const template = TEMPLATES.find((entry) => entry.slug === slug);
  const page = template?.pages.find((entry) => entry.path === path);
  return template && page && { page, template };
};

const PreviewLink: TemplatePreviewProps["link"] = ({ href, ...props }) => (
  <Link to={href} {...props} />
);

const TemplatePreview = () => {
  const { _splat, slug } = useParams({ from: "/templates/$slug/$" });
  const found = findPage(slug, _splat);
  if (!found) {
    return null;
  }
  const Preview = findPreview(slug);
  return (
    <>
      {Preview ? (
        // oxlint-disable-next-line react/static-components -- looked up from module scope, never created here
        <Preview
          basePath={found.template.href}
          link={PreviewLink}
          page={found.page.path}
        />
      ) : (
        <p className="text-muted-foreground grid min-h-svh place-items-center p-6 text-center text-sm">
          The live preview is available on transition-kit.space.
        </p>
      )}
      <TemplateBar template={found.template} />
    </>
  );
};

export const Route = createFileRoute("/templates/$slug/$")({
  component: TemplatePreview,
  head: ({ params }) => {
    const found = findPage(params.slug, params._splat);
    if (!found) {
      return {};
    }
    const { page, template } = found;
    return createPageMetadata({
      description: template.description,
      path: templatePageHref(template, page.path),
      title: page.path
        ? `${page.title} Page, ${template.title} Template`
        : `${template.title} Template for React and shadcn/ui`,
    });
  },
  loader: ({ params }) => {
    if (!findPage(params.slug, params._splat)) {
      throw notFound();
    }
  },
});
