import { createFileRoute } from "@tanstack/react-router";

import { SectionGallery } from "@/components/section-gallery";
import { SectionPage } from "@/components/section-page";
import { ROUTES } from "@/constants/routes";
import { COMPONENTS } from "@/lib/sections";
import { createPageMetadata } from "@/seo/metadata";

const DESCRIPTION =
  "Animated React components for real products: selects, popovers, buttons, sliders, accordions, customer stories, notifications and prompt inputs, built with Motion and installed with the shadcn CLI.";

const ComponentsPage = () => (
  <SectionPage
    title="Animated UI Components"
    description={DESCRIPTION}
    path={ROUTES.COMPONENTS}
  >
    <SectionGallery items={COMPONENTS} />
  </SectionPage>
);

export const Route = createFileRoute("/_site/components")({
  component: ComponentsPage,
  head: () =>
    createPageMetadata({
      description: DESCRIPTION,
      path: ROUTES.COMPONENTS,
      title: "Animated UI Component Examples for shadcn/ui (Live Demos)",
    }),
});
