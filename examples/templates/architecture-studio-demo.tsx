import type { TemplatePreviewProps } from "@/lib/templates";
import { ArchitectureContact } from "@/registry/templates/architecture-studio/contact";
import { ArchitectureHome } from "@/registry/templates/architecture-studio/home";
import { StudioLayout } from "@/registry/templates/architecture-studio/layout";
import { ArchitectureProject } from "@/registry/templates/architecture-studio/project";
import { ArchitectureProjects } from "@/registry/templates/architecture-studio/projects";
import { ArchitectureServices } from "@/registry/templates/architecture-studio/services";
import { ArchitectureOffice } from "@/registry/templates/architecture-studio/studio";

const Page = ({ page }: { page: string }) => {
  switch (page) {
    case "": {
      return <ArchitectureHome />;
    }
    case "projects": {
      return <ArchitectureProjects />;
    }
    case "studio": {
      return <ArchitectureOffice />;
    }
    case "services": {
      return <ArchitectureServices />;
    }
    case "contact": {
      return <ArchitectureContact />;
    }
    default: {
      return <ArchitectureProject id={page.slice("projects/".length)} />;
    }
  }
};

export const ArchitectureStudioDemo = ({
  page,
  ...layout
}: TemplatePreviewProps) => (
  <StudioLayout {...layout}>
    <Page page={page} />
  </StudioLayout>
);
