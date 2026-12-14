import { docsUrlForItem } from "@/lib/docs";
import { items } from "@/registry/items";
import type { ItemGroup, ItemSource } from "@/registry/items";

export const REGISTRY_NAMESPACE = "@transition-kit";

export const ITEM_GROUPS: { group: ItemGroup; title: string }[] = [
  { group: "theme", title: "Theme Transitions" },
  { group: "page", title: "Page Transitions" },
  { group: "ui", title: "UI Components (View Transitions)" },
  { group: "motion", title: "Motion Components" },
];

export const installCommand = (name: string) =>
  `npx shadcn@latest add ${REGISTRY_NAMESPACE}/${name}`;

export const itemDocsPath = (item: ItemSource) => docsUrlForItem(item.name);

/** Markdown bullet list of every item in a group, with install command and docs link. */
export const itemsMarkdown = (base: string, group: ItemGroup) =>
  items
    .filter((item) => item.group === group)
    .map(
      (item) =>
        `- [${item.title}](${base}${itemDocsPath(item)}.md) (\`${item.name}\`, ${item.kind}): ${item.description} Install: \`${installCommand(item.name)}\``
    )
    .join("\n");
