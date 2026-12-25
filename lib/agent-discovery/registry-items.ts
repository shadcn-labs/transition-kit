import { docsUrlForItem, isTemplate } from "@/lib/docs";
import { items } from "@/registry/items";
import type { ItemGroup, ItemSource } from "@/registry/items";

export const REGISTRY_NAMESPACE = "@transition-kit";

export const ITEM_GROUPS: { group: ItemGroup; title: string }[] = [
  { group: "motion", title: "Components (Motion)" },
  { group: "templates", title: "Page Templates" },
  { group: "theme", title: "Theme Transitions (View Transitions)" },
  { group: "ui", title: "Theme Controls (View Transitions)" },
  { group: "page", title: "Page Transitions (View Transitions)" },
];

/** Legacy core with no docs page. */
const LEGACY_ITEM = "ui-transition";

export const groupItems = (group: ItemGroup) =>
  items.filter((item) => item.group === group && item.name !== LEGACY_ITEM);

export const installCommand = (name: string) =>
  `npx shadcn@latest add ${REGISTRY_NAMESPACE}/${name}`;

export const itemDocsPath = (item: ItemSource) => docsUrlForItem(item.name);

/** Markdown bullet list of every item in a group, with install command and docs link. */
export const itemsMarkdown = (base: string, group: ItemGroup) =>
  groupItems(group)
    .map(
      (item) =>
        `- [${item.title}](${base}${itemDocsPath(item)}${isTemplate(item.name) ? "" : ".md"}) (\`${item.name}\`, ${item.kind}): ${item.description} Install: \`${installCommand(item.name)}\``
    )
    .join("\n");
