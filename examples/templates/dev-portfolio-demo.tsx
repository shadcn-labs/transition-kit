import type { TemplatePreviewProps } from "@/lib/templates";
import { DevGallery } from "@/registry/templates/dev-portfolio/gallery";
import { DevHome } from "@/registry/templates/dev-portfolio/home";
import { DevLayout } from "@/registry/templates/dev-portfolio/layout";
import { DevProject } from "@/registry/templates/dev-portfolio/project";
import { DevProjects } from "@/registry/templates/dev-portfolio/projects";

const Page = ({ page }: { page: string }) => {
  switch (page) {
    case "": {
      return <DevHome />;
    }
    case "projects": {
      return <DevProjects />;
    }
    case "gallery": {
      return <DevGallery />;
    }
    default: {
      return <DevProject slug={page.slice("projects/".length)} />;
    }
  }
};

export const DevPortfolioDemo = ({ page, ...layout }: TemplatePreviewProps) => (
  <DevLayout {...layout}>
    <Page page={page} />
  </DevLayout>
);
