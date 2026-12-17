"use client";

import { useNavigate } from "@tanstack/react-router";
import type { Root as PageTreeRoot } from "fumadocs-core/page-tree";
import {
  ArrowRightIcon,
  ComponentIcon,
  CornerDownLeftIcon,
  PanelsTopLeftIcon,
  SparklesIcon,
  SunMoonIcon,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { Separator } from "@/components/ui/separator";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { useFeedback } from "@/hooks/use-feedback";
import { useIsMac } from "@/hooks/use-is-mac";
import { useMutationObserver } from "@/hooks/use-mutation-observer";
import {
  PACKAGE_RUNNERS,
  usePackageManager,
} from "@/hooks/use-package-manager";
import { getTreeGroups } from "@/lib/page-tree";
import { cn } from "@/lib/utils";
import type { ItemGroup } from "@/registry/items";

type DocUrlKind = { kind: ItemGroup; name: string } | { kind: "doc" };

const GROUP_HEADING_CLS =
  "!p-0 [&_[cmdk-group-heading]]:scroll-mt-16 [&_[cmdk-group-heading]]:!p-3 [&_[cmdk-group-heading]]:!pb-1";

const parseDocPageUrl = (url: string): DocUrlKind => {
  const match = url.match(/^\/docs\/components\/(theme|page|ui)\/([^/]+)$/);
  if (match) {
    const kind = match[1] as ItemGroup;
    return { kind, name: `${kind}/${match[2]}` };
  }
  const motion = url.match(/^\/docs\/motion\/([^/]+)$/);
  if (motion) {
    return { kind: "motion", name: `motion/${motion[1]}` };
  }
  return { kind: "doc" };
};

const searchKeywordsFromUrl = (url: string) => {
  const segments = url.split("/").filter(Boolean);
  return segments.flatMap((segment) =>
    segment.includes("-") ? [segment, ...segment.split("-")] : [segment]
  );
};

const buildDocPageKeywords = (
  parsed: DocUrlKind,
  url: string,
  breadcrumb: string[]
): string[] => [
  ...(parsed.kind === "doc" ? [] : [parsed.kind]),
  ...breadcrumb.filter(Boolean).flatMap((s) => [s, s.toLowerCase()]),
  ...searchKeywordsFromUrl(url),
];

const DocPageLeadingIcon = ({ parsed }: { parsed: DocUrlKind }) => {
  if (parsed.kind === "theme") {
    return <SunMoonIcon />;
  }
  if (parsed.kind === "page") {
    return <PanelsTopLeftIcon />;
  }
  if (parsed.kind === "ui") {
    return <ComponentIcon />;
  }
  if (parsed.kind === "motion") {
    return <SparklesIcon />;
  }
  return <ArrowRightIcon />;
};

const CommandMenuItem = ({
  children,
  className,
  onHighlight,
  ...props
}: React.ComponentProps<typeof CommandItem> & {
  onHighlight?: () => void;
  "data-selected"?: string;
  "aria-selected"?: string;
}) => {
  const ref = useRef<HTMLDivElement>(null);

  useMutationObserver(ref, (mutations) => {
    for (const mutation of mutations) {
      if (
        mutation.type === "attributes" &&
        mutation.attributeName === "aria-selected" &&
        ref.current?.getAttribute("aria-selected") === "true"
      ) {
        onHighlight?.();
      }
    }
  });

  return (
    <CommandItem
      ref={ref}
      className={cn(
        "data-[selected=true]:border-border/50 data-[selected=true]:bg-muted/70 dark:data-[selected=true]:border-input dark:data-[selected=true]:bg-input/50 h-9 rounded-md border border-transparent px-3! font-medium",
        className
      )}
      {...props}
    >
      {children}
    </CommandItem>
  );
};

export const CommandMenu = ({
  navItems,
  tree,
  ...props
}: React.ComponentProps<typeof Dialog> & {
  navItems: { href: string; label: string }[];
  tree: PageTreeRoot;
}) => {
  const navigate = useNavigate();
  const isMac = useIsMac();
  const [{ packageManager }] = usePackageManager();
  const [open, setOpen] = useState(false);
  const [showGoToPage, setShowGoToPage] = useState(false);
  const [copyPayload, setCopyPayload] = useState("");
  const copyFeedback = useFeedback({ sound: "copy" });

  const { copyToClipboard } = useCopyToClipboard();

  const treeGroups = useMemo(
    () => [
      ...getTreeGroups(tree, "view-transitions"),
      ...getTreeGroups(tree, "motion"),
    ],
    [tree]
  );

  const handleDocPageHighlight = useCallback(
    (item: { url: string; name?: string }) => {
      setShowGoToPage(true);
      const parsed = parseDocPageUrl(item.url);
      setCopyPayload(
        parsed.kind === "doc"
          ? ""
          : `${PACKAGE_RUNNERS[packageManager]} shadcn@latest add @transition-kit/${parsed.name}`
      );
    },
    [packageManager]
  );

  const runCommand = useCallback((command: () => unknown) => {
    setOpen(false);
    command();
  }, []);

  const handleOpenClick = useCallback(() => setOpen(true), []);

  const handleFilter = useCallback(
    (value: string, search: string, keywords?: string[]) => {
      const extendValue = `${value} ${keywords?.join(" ") || ""}`;
      if (extendValue.toLowerCase().includes(search.toLowerCase())) {
        return 1;
      }
      return 0;
    },
    []
  );

  const renderDocPageItem = (
    title: string,
    url: string,
    breadcrumb: string[]
  ) => {
    const parsed = parseDocPageUrl(url);
    return (
      <CommandMenuItem
        key={url}
        keywords={buildDocPageKeywords(parsed, url, breadcrumb)}
        value={[...breadcrumb, title].filter(Boolean).join(" ")}
        onHighlight={() => handleDocPageHighlight({ name: title, url })}
        onSelect={() => runCommand(() => navigate({ to: url }))}
      >
        <DocPageLeadingIcon parsed={parsed} />
        {title}
      </CommandMenuItem>
    );
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || e.key === "/") {
        if (
          (e.target instanceof HTMLElement && e.target.isContentEditable) ||
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement ||
          e.target instanceof HTMLSelectElement
        ) {
          return;
        }

        e.preventDefault();
        setOpen((prev) => !prev);
      }

      if (
        open &&
        e.key === "c" &&
        (e.metaKey || e.ctrlKey) &&
        copyPayload.includes("shadcn@latest")
      ) {
        runCommand(() => {
          copyFeedback();
          copyToClipboard(copyPayload);
        });
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [open, copyPayload, runCommand, copyToClipboard, copyFeedback]);

  return (
    <Dialog open={open} onOpenChange={setOpen} sounds>
      <DialogTrigger asChild>
        <Button
          variant="secondary"
          className={cn(
            "bg-surface text-surface-foreground/60 dark:bg-card relative h-8 w-full justify-start pl-2.5 font-normal shadow-none sm:pr-12 md:w-40 lg:w-56 xl:w-64"
          )}
          onClick={handleOpenClick}
          {...props}
        >
          <span className="hidden lg:inline-flex">Search documentation...</span>
          <span className="inline-flex lg:hidden">Search...</span>
          <div className="absolute top-1.5 right-1.5 hidden gap-1 sm:flex">
            <Kbd>{isMac ? "⌘" : "Ctrl"}</Kbd>
            <Kbd className="aspect-square">K</Kbd>
          </div>
        </Button>
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className="border-border/70 rounded-xl bg-clip-padding p-2 pb-11 shadow-[0_24px_48px_-16px_rgb(0_0_0/0.18)] ring-4 ring-black/[0.03] dark:border-transparent dark:bg-neutral-900 dark:shadow-2xl dark:ring-neutral-800"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Search documentation...</DialogTitle>
          <DialogDescription>Search for a command to run...</DialogDescription>
        </DialogHeader>
        <Command
          className="**:data-[slot=command-input-wrapper]:bg-muted/40 **:data-[slot=command-input-wrapper]:border-border/70 dark:**:data-[slot=command-input-wrapper]:bg-input/50 dark:**:data-[slot=command-input-wrapper]:border-input rounded-none bg-transparent **:data-[slot=command-input]:h-9! **:data-[slot=command-input]:py-0 **:data-[slot=command-input-wrapper]:mb-0 **:data-[slot=command-input-wrapper]:h-9! **:data-[slot=command-input-wrapper]:rounded-md **:data-[slot=command-input-wrapper]:border"
          filter={handleFilter}
        >
          <CommandInput placeholder="Search documentation..." />
          <CommandList className="no-scrollbar min-h-80 scroll-pt-2 scroll-pb-1.5">
            <CommandEmpty className="text-muted-foreground py-12 text-center text-sm">
              No results found.
            </CommandEmpty>
            {navItems && navItems.length > 0 && (
              <CommandGroup heading="Pages" className={GROUP_HEADING_CLS}>
                {navItems.map((item) => (
                  <CommandMenuItem
                    key={item.href}
                    value={`Navigation ${item.label}`}
                    keywords={["nav", "navigation", item.label.toLowerCase()]}
                    onHighlight={() => {
                      setShowGoToPage(true);
                      setCopyPayload("");
                    }}
                    onSelect={() =>
                      runCommand(() => navigate({ to: item.href }))
                    }
                  >
                    <ArrowRightIcon />
                    {item.label}
                  </CommandMenuItem>
                ))}
              </CommandGroup>
            )}
            {treeGroups.map((group) => (
              <CommandGroup
                key={group.label}
                className={GROUP_HEADING_CLS}
                heading={group.label}
              >
                {group.pages.map((page) =>
                  renderDocPageItem(
                    typeof page.name === "string"
                      ? page.name
                      : String(page.name),
                    page.url,
                    [group.label]
                  )
                )}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
        <div className="text-muted-foreground absolute inset-x-0 bottom-0 z-20 flex h-10 items-center gap-2 overflow-hidden rounded-b-xl border-t border-t-border/60 bg-muted/40 px-4 text-xs font-medium dark:border-t-neutral-700 dark:bg-neutral-800">
          <div className="flex items-center gap-2 shrink-0">
            <Kbd className="shrink-0">
              <CornerDownLeftIcon />
            </Kbd>{" "}
            {showGoToPage ? (
              <span className="min-w-0 truncate">Go to Page</span>
            ) : null}
          </div>
          {copyPayload && (
            <>
              <Separator orientation="vertical" className="h-4!" />
              <div className="flex min-w-0 items-center gap-1">
                <Kbd className="shrink-0">{isMac ? "⌘" : "Ctrl"}</Kbd>
                <Kbd className="shrink-0">C</Kbd>
                <span className="min-w-0 truncate">{copyPayload}</span>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
