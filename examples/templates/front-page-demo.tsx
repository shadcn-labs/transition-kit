import type { TemplatePreviewProps } from "@/lib/templates";
import { PaperAbout } from "@/registry/templates/front-page/about";
import { PaperContact } from "@/registry/templates/front-page/contact";
import { PaperHome } from "@/registry/templates/front-page/home";
import { PaperLayout } from "@/registry/templates/front-page/layout";
import { PaperStory } from "@/registry/templates/front-page/story";
import { PaperWork } from "@/registry/templates/front-page/work";

const Page = ({ page }: { page: string }) => {
  switch (page) {
    case "": {
      return <PaperHome />;
    }
    case "work": {
      return <PaperWork />;
    }
    case "about": {
      return <PaperAbout />;
    }
    case "contact": {
      return <PaperContact />;
    }
    default: {
      return <PaperStory id={page.slice("work/".length)} />;
    }
  }
};

export const FrontPageDemo = ({ page, ...layout }: TemplatePreviewProps) => (
  <PaperLayout {...layout}>
    <Page page={page} />
  </PaperLayout>
);
