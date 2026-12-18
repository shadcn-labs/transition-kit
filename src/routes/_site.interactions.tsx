import { createFileRoute } from "@tanstack/react-router";

import { SectionGallery } from "@/components/section-gallery";
import { SectionPage } from "@/components/section-page";
import { ROUTES } from "@/constants/routes";
import { INTERACTIONS } from "@/lib/sections";
import { createPageMetadata } from "@/seo/metadata";

const DESCRIPTION =
  "React interactions you hold, drag and scroll: a hold-to-confirm button, an elastic slider, a draggable carousel and a nightfall scene, built with Motion and installed with the shadcn CLI.";

const InteractionsPage = () => (
  <SectionPage
    title="Interactions"
    description={DESCRIPTION}
    path={ROUTES.INTERACTIONS}
  >
    <SectionGallery items={INTERACTIONS} />
  </SectionPage>
);

export const Route = createFileRoute("/_site/interactions")({
  component: InteractionsPage,
  head: () =>
    createPageMetadata({
      description: DESCRIPTION,
      path: ROUTES.INTERACTIONS,
      title: "Animated React Interactions",
    }),
});
