import { createFileRoute } from "@tanstack/react-router";

import { HomeGallery } from "@/components/home-gallery";
import { Faq } from "@/components/landing/faq";
import { Hero } from "@/components/landing/hero";
import { Install } from "@/components/landing/install";
import { Pro } from "@/components/landing/pro";
import { Sponsors } from "@/components/landing/sponsors";
import { PageTransition } from "@/components/page-transition";
import { ROUTES } from "@/constants/routes";
import { PRO_SALES_OPEN } from "@/lib/plans";
import { BreadcrumbJsonLd } from "@/seo/json-ld";
import { homepageMetadata } from "@/seo/metadata";

const Rule = () => <div aria-hidden="true" className="border-t" />;

const IndexPage = () => (
  <>
    <BreadcrumbJsonLd items={[{ name: "Home", path: ROUTES.HOME }]} />
    <PageTransition>
      <Hero />
    </PageTransition>
    <Rule />
    <HomeGallery />
    <Rule />
    <Install />
    {PRO_SALES_OPEN ? (
      <>
        <Rule />
        <Pro />
      </>
    ) : null}
    <Rule />
    <Sponsors />
    <Rule />
    <Faq />
  </>
);

export const Route = createFileRoute("/_site/")({
  component: IndexPage,
  head: () => homepageMetadata,
});
