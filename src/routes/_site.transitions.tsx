import { createFileRoute } from "@tanstack/react-router";

import { TransitionHubs } from "@/components/component-catalog";
import { ItemGrid } from "@/components/item-grid";
import { SectionPage } from "@/components/section-page";
import { ROUTES } from "@/constants/routes";
import { createPageMetadata } from "@/seo/metadata";

const DESCRIPTION =
  "Theme transitions that reveal light and dark from where the user clicked, and page transitions that fade, blur or close like an iris between routes. Built on React's <ViewTransition>.";

const Section = ({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) => (
  <section className="flex flex-col gap-1 border-b px-4 py-8 last:border-b-0 md:px-8">
    <h2 className="text-lg font-medium tracking-tight">{title}</h2>
    <p className="text-muted-foreground text-sm">{description}</p>
    {children}
  </section>
);

const TransitionsPage = () => (
  <SectionPage
    title="Transitions"
    description={DESCRIPTION}
    path={ROUTES.TRANSITIONS}
  >
    <Section
      title="Get started"
      description="One provider for theme changes, one boundary for route changes."
    >
      <TransitionHubs />
    </Section>
    <Section
      title="Theme transitions"
      description="Click a preview to switch its theme. Each style is one stylesheet."
    >
      <ItemGrid group="theme" kind="style" className="lg:grid-cols-3" />
    </Section>
    <Section
      title="Page transitions"
      description="Click a preview to navigate. Each style is one stylesheet."
    >
      <ItemGrid group="page" kind="style" className="lg:grid-cols-3" />
    </Section>
  </SectionPage>
);

export const Route = createFileRoute("/_site/transitions")({
  component: TransitionsPage,
  head: () =>
    createPageMetadata({
      description: DESCRIPTION,
      path: ROUTES.TRANSITIONS,
      title: "Theme and Page Transitions for React",
    }),
});
