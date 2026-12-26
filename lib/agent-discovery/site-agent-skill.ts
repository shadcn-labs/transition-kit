import { LINK } from "@/constants/links";
import { ROUTES } from "@/constants/routes";
import { SITE } from "@/constants/site";
import {
  groupItems,
  installCommand,
  ITEM_GROUPS,
  itemDocsPath,
  REGISTRY_NAMESPACE,
} from "@/lib/agent-discovery/registry-items";

const itemList = ITEM_GROUPS.map(
  ({ group, title }) => `### ${title}

${groupItems(group)
  .map(
    (item) =>
      `- \`${item.name}\` (${item.kind}): ${item.description} Docs: ${SITE.URL}${itemDocsPath(item)}`
  )
  .join("\n")}`
).join("\n\n");

export const SITE_AGENT_SKILL_MD = `# ${SITE.NAME}

## Summary

Help users install and use ${SITE.NAME}: ${SITE.DESCRIPTION.LONG}

Source: ${LINK.GITHUB}

## Requirements

- Theme and page transitions and the theme controls: React 19.3 or newer (\`<ViewTransition>\`, \`startTransition\`, \`addTransitionType\`).
- Components (\`motion/<slug>\`): React 19 and the \`motion\` package, installed as a dependency by either CLI.
- Tailwind CSS. The shadcn CLI also needs a \`components.json\` (\`npx shadcn@latest init\`); the transition-kit CLI needs no \`components.json\`, only a path alias such as \`@/*\` in tsconfig (it adapts to \`~/*\` and others).

## Installing

- transition-kit CLI, no \`components.json\` needed (requires a path alias such as \`@/*\`): \`npx @transition-kit/cli add <name>\` (for example \`npx @transition-kit/cli add select theme-transition\`). Same files and paths as the shadcn CLI. Docs: ${SITE.URL}${ROUTES.DOCS_CLI}
- shadcn CLI: register the namespace below, then \`npx shadcn@latest add ${REGISTRY_NAMESPACE}/<name>\`.

## Registry

- Namespace: \`${REGISTRY_NAMESPACE}\` resolves to \`${SITE.URL}/r/{name}.json\`.
- Add it to \`components.json\` with \`npx shadcn@latest registry add ${SITE.REGISTRY_NAMESPACE}\`, or install by URL: \`npx shadcn@latest add ${SITE.REGISTRY}/theme-transition.json\`.
- Registry index: ${SITE.URL}${ROUTES.REGISTRY}
- Item names mirror the docs URLs: bare slugs for cores and theme controls (\`theme-transition\`, \`theme-toggle-button\`), \`theme/<slug>\` or \`page/<slug>\` for styles, \`motion/<slug>\` for components.

## Theme transitions

1. Install the core (it includes the Circle Reveal default style): \`${installCommand("theme-transition")}\`
2. Wrap the app in \`ThemeTransitionProvider\` (render \`ThemeTransitionScript\` in \`<head>\` to avoid a flash of the wrong theme).
3. Call \`useThemeTransition().toggleTheme({ transition: "circle-reveal", origin })\` or \`setTheme(theme, { transition, origin })\`, or install a ready-made control such as \`theme-toggle-button\`.

## Page transitions

1. Install the core (it includes the Fade default style): \`${installCommand("page-transition")}\`
2. Wrap the routed content in \`<PageTransition id={pathname} transition="blur">\`.
3. Navigate inside \`navigateWithTransition(() => navigate(to))\`; pass \`{ direction: "back" }\` for backward navigation.

## Components

Built with \`motion/react\`.

1. Install a component: \`${installCommand("motion/select")}\`
2. Import it from \`@/components/motion/<slug>\`, e.g. \`import { Select } from "@/components/motion/select"\`. Each file is self-contained and respects reduced motion without a provider.

## Items

${itemList}

## Docs

- Installation: ${SITE.URL}${ROUTES.DOCS_INSTALLATION}
- CLI: ${SITE.URL}${ROUTES.DOCS_CLI}
- Components: ${SITE.URL}${ROUTES.DOCS_MOTION}
- Templates: ${SITE.URL}${ROUTES.DOCS_TEMPLATES}
- Theme and page transitions, theme controls: ${SITE.URL}${ROUTES.DOCS_COMPONENTS}
- LLM index: ${SITE.URL}${ROUTES.LLMS}

## MCP

This site is a shadcn-compatible registry. For MCP workflows, use the shadcn MCP server: ${LINK.SHADCN_MCP_DOCS}
`;

export const siteAgentSkillDigest = async (): Promise<string> => {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(SITE_AGENT_SKILL_MD)
  );
  const hex = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");

  return `sha256:${hex}`;
};
