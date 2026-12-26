import type { TemplatePreviewProps } from "@/lib/templates";
import { LineHome } from "@/registry/templates/linework/home";
import { LineLayout } from "@/registry/templates/linework/layout";
import { LineNotes } from "@/registry/templates/linework/notes";
import { LineProject } from "@/registry/templates/linework/project";
import { LineWork } from "@/registry/templates/linework/work";

const Page = ({ page }: { page: string }) => {
  switch (page) {
    case "": {
      return <LineHome />;
    }
    case "work": {
      return <LineWork />;
    }
    case "notes": {
      return <LineNotes />;
    }
    default: {
      return <LineProject slug={page.slice("work/".length)} />;
    }
  }
};

export const LineworkDemo = ({ page, ...layout }: TemplatePreviewProps) => (
  <LineLayout {...layout}>
    <Page page={page} />
  </LineLayout>
);
