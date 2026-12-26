import { createFileRoute } from "@tanstack/react-router";

import { SectionPage } from "@/components/section-page";
import { TemplateCard } from "@/components/template-card";
import { ROUTES } from "@/constants/routes";
import { TEMPLATES } from "@/lib/templates";
import { createPageMetadata } from "@/seo/metadata";

const DESCRIPTION =
  "Complete sites for portfolios and agencies, animated with Motion, installed with the shadcn CLI and ready for any React router.";

const TemplatesPage = () => (
  <SectionPage
    title="Templates"
    description={DESCRIPTION}
    path={ROUTES.TEMPLATES}
  >
    <div className="grid gap-4 px-4 py-8 sm:grid-cols-2 md:px-8 lg:grid-cols-3">
      {TEMPLATES.map((template) => (
        <TemplateCard key={template.name} template={template} />
      ))}
    </div>
  </SectionPage>
);

export const Route = createFileRoute("/_site/templates")({
  component: TemplatesPage,
  head: () =>
    createPageMetadata({
      description: DESCRIPTION,
      path: ROUTES.TEMPLATES,
      title: "React Website Templates for shadcn/ui",
    }),
});
