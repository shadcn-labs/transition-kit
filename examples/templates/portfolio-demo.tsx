import type { TemplatePreviewProps } from "@/lib/templates";
import { PortfolioAbout } from "@/registry/templates/portfolio/about";
import { PortfolioContact } from "@/registry/templates/portfolio/contact";
import { PortfolioHome } from "@/registry/templates/portfolio/home";
import { PortfolioLayout } from "@/registry/templates/portfolio/layout";
import { PortfolioSeries } from "@/registry/templates/portfolio/series";
import { PortfolioWork } from "@/registry/templates/portfolio/work";

const Page = ({ page }: { page: string }) => {
  switch (page) {
    case "": {
      return <PortfolioHome />;
    }
    case "work": {
      return <PortfolioWork />;
    }
    case "about": {
      return <PortfolioAbout />;
    }
    case "contact": {
      return <PortfolioContact />;
    }
    default: {
      return <PortfolioSeries slug={page.slice("work/".length)} />;
    }
  }
};

export const PortfolioDemo = ({ page, ...layout }: TemplatePreviewProps) => (
  <PortfolioLayout {...layout}>
    <Page page={page} />
  </PortfolioLayout>
);
