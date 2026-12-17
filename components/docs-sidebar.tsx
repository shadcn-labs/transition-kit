"use client";

import { Link, useLocation } from "@tanstack/react-router";

import { NewBadge, ProBadge } from "@/components/pro-badge";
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
import { TOP_LEVEL_SECTIONS } from "@/constants/nav";
import { ROUTES } from "@/constants/routes";
import { NEW_DOCS_URLS, PRO_DOCS_URLS } from "@/lib/docs";
import { DOCS_NAV_GROUPS } from "@/lib/sections";

/** Docs URLs flagged as new, marked with a dot in the sidebar. */
const PAGES_NEW = NEW_DOCS_URLS;

/** The section whose URL is the longest prefix of the current path. */
const activeSectionHref = (pathname: string) =>
  TOP_LEVEL_SECTIONS.map(({ href }) => href)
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
          <NewBadge className="ml-auto" />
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

export const DocsSidebar = (props: React.ComponentProps<typeof Sidebar>) => {
  const pathname = useLocation({ select: (location) => location.pathname });
  const activeSection = activeSectionHref(pathname);

  return (
    <Sidebar
      className="text-sidebar-foreground sticky top-(--header-height) z-30 hidden h-[calc(100svh-var(--header-height))] w-full flex-col overscroll-none bg-transparent lg:flex"
      collapsible="none"
      {...props}
    >
      <ScrollFade className="flex-1">
        <SidebarContent className="flex-none gap-4 overflow-visible px-3 py-5">
          <SidebarGroup>
            <SidebarGroupLabel className={GROUP_LABEL_CLS}>
              Sections
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className={MENU_CLS}>
                {TOP_LEVEL_SECTIONS.map(({ name, href }) => (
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
          {DOCS_NAV_GROUPS.map((group) => (
            <SidebarPageGroup
              key={group.label}
              label={group.label}
              pages={group.pages}
              pathname={pathname}
            />
          ))}
        </SidebarContent>
      </ScrollFade>
    </Sidebar>
  );
};
