import { createFileRoute, notFound, useParams } from "@tanstack/react-router";
import type { ComponentType } from "react";

import { TemplateBar } from "@/components/template-bar";
import { TEMPLATES } from "@/lib/templates";
import { Portfolio } from "@/registry/templates/portfolio";
import { createPageMetadata } from "@/seo/metadata";

/**
 * Bundled with this route instead of `lazy`, which drops the server-rendered
 * page for a moment while its chunk loads. Empty without the Pro source.
 */
const PRO_PREVIEWS = import.meta.glob<Record<string, ComponentType>>(
  "/registry/pro/examples/templates/*-demo.tsx",
  { eager: true }
);

const findPreview = (slug: string): ComponentType | undefined => {
  if (slug === "portfolio") {
    return Portfolio;
  }
  const module =
    PRO_PREVIEWS[`/registry/pro/examples/templates/${slug}-demo.tsx`];
  return module && Object.values(module)[0];
};

const findTemplate = (slug: string) =>
  TEMPLATES.find((template) => template.slug === slug);

const TemplatePage = () => {
  const { slug } = useParams({ from: "/templates/$slug" });
  const template = findTemplate(slug);
  if (!template) {
    return null;
  }
  const Preview = findPreview(slug);
  return (
    <>
      {Preview ? (
        // oxlint-disable-next-line react/static-components -- looked up from module scope, never created here
        <Preview />
      ) : (
        <p className="text-muted-foreground grid min-h-svh place-items-center p-6 text-center text-sm">
          The live preview is available on transition-kit.space.
        </p>
      )}
      <TemplateBar template={template} />
    </>
  );
};

export const Route = createFileRoute("/templates/$slug")({
  component: TemplatePage,
  head: ({ params }) => {
    const template = findTemplate(params.slug);
    return template
      ? createPageMetadata({
          description: template.description,
          path: template.href,
          title: `${template.title} Template for React and shadcn/ui`,
        })
      : {};
  },
  loader: ({ params }) => {
    if (!findTemplate(params.slug)) {
      throw notFound();
    }
  },
});
