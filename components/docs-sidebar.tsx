"use client";

import { Link, useLocation } from "@tanstack/react-router";
import type { Root as PageTreeRoot } from "fumadocs-core/page-tree";

import { DocsEditorcnCard } from "@/components/docs-editorcn-card";
import { DocsLibrarySwitcher } from "@/components/docs-library-switcher";
import { ProBadge } from "@/components/pro-badge";
import { ScrollFade } from "@/components/scroll-fade";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { sectionsForLibrary } from "@/constants/nav";
import { ROUTES } from "@/constants/routes";
import { docsLibraryForPath, NEW_DOCS_URLS, PRO_DOCS_URLS } from "@/lib/docs";
import type { DocsLibrary } from "@/lib/docs";
import { getTreeGroups } from "@/lib/page-tree";

/** Docs URLs flagged as new, marked with a dot in the sidebar. */
const PAGES_NEW = NEW_DOCS_URLS;

/** The section whose URL is the longest prefix of the current path. */
const activeSectionHref = (pathname: string, library: DocsLibrary) =>
  sectionsForLibrary(library)
    .map(({ href }) => href)
    .filter((href) =>
      href === ROUTES.DOCS
        ? pathname === href
        : pathname === href || pathname.startsWith(`${href}/`)
    )
    .toSorted((a, b) => b.length - a.length)[0];

const MENU_BUTTON_CLS =
  "relative h-8 w-full overflow-visible rounded-md px-2.5 text-sm font-normal text-muted-foreground transition-colors duration-150 ease-out hover:bg-muted/60 hover:text-foreground active:bg-muted/60 motion-reduce:transition-none data-[active=true]:bg-transparent data-[active=true]:font-medium data-[active=true]:text-foreground";
const GROUP_LABEL_CLS =
  "text-muted-foreground h-7 justify-between px-2.5 text-xs font-medium";

const MENU_CLS = "gap-px";

/** Glides to the clicked row: globals.css names it during `nav-sidebar` navigations. */
const ActiveIndicator = ({ kind }: { kind: "page" | "section" }) => (
  <span
    aria-hidden="true"
    data-sidebar-indicator={kind}
    className="bg-muted absolute inset-0 -z-10 rounded-md"
  />
);

const SidebarMenuItemLink = ({
  href,
  isActive,
  kind = "page",
  children,
}: {
  href: string;
  isActive: boolean;
  kind?: "page" | "section";
  children: React.ReactNode;
}) => (
  <SidebarMenuItem>
    <SidebarMenuButton asChild className={MENU_BUTTON_CLS} isActive={isActive}>
      <Link
        to={href}
        viewTransition={{ types: ["nav-sidebar"] }}
        className="isolate"
      >
        {isActive && <ActiveIndicator kind={kind} />}
        <span className="truncate">{children}</span>
        {PRO_DOCS_URLS.has(href) && <ProBadge className="ml-auto" />}
        {PAGES_NEW.has(href) && !PRO_DOCS_URLS.has(href) && (
          <span className="bg-brand/10 text-brand-text ml-auto rounded-full px-1.5 text-[0.65rem] leading-4 font-medium">
            New
          </span>
        )}
      </Link>
    </SidebarMenuButton>
  </SidebarMenuItem>
);

const SidebarPageGroup = ({
  label,
  pages,
  pathname,
}: {
  label: React.ReactNode;
  pages: { url: string; name: React.ReactNode }[];
  pathname: string;
}) => {
  if (pages.length === 0) {
    return null;
  }

  return (
    <SidebarGroup>
      <SidebarGroupLabel className={GROUP_LABEL_CLS}>
        {label}
        <span className="text-muted-foreground/70 font-normal tabular-nums">
          {pages.length}
        </span>
      </SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu className={MENU_CLS}>
          {pages.map((page) => (
            <SidebarMenuItemLink
              key={page.url}
              href={page.url}
              isActive={page.url === pathname}
            >
              {page.name}
            </SidebarMenuItemLink>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
};

export const DocsSidebar = ({
  tree,
  ...props
}: React.ComponentProps<typeof Sidebar> & { tree: PageTreeRoot }) => {
  const pathname = useLocation({ select: (location) => location.pathname });
  const library = docsLibraryForPath(pathname);
  const treeGroups = getTreeGroups(tree, library);
  const activeSection = activeSectionHref(pathname, library);

  return (
    <Sidebar
      className="text-sidebar-foreground sticky top-(--header-height) z-30 hidden h-[calc(100svh-var(--header-height))] w-full flex-col overscroll-none bg-transparent lg:flex"
      collapsible="none"
      {...props}
    >
      <ScrollFade className="flex-1">
        <SidebarContent className="flex-none gap-4 overflow-visible px-3 py-5">
          <DocsLibrarySwitcher library={library} className="mx-1" />
          <SidebarGroup>
            <SidebarGroupLabel className={GROUP_LABEL_CLS}>
              Sections
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className={MENU_CLS}>
                {sectionsForLibrary(library).map(({ name, href }) => (
                  <SidebarMenuItemLink
                    key={name}
                    href={href}
                    isActive={href === activeSection}
                    kind="section"
                  >
                    {name}
                  </SidebarMenuItemLink>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          {treeGroups.map((group) => (
            <SidebarPageGroup
              key={group.label}
              label={group.label}
              pages={group.pages}
              pathname={pathname}
            />
          ))}
        </SidebarContent>
      </ScrollFade>
      <DocsEditorcnCard className="shrink-0 border-t" />
    </Sidebar>
  );
};
