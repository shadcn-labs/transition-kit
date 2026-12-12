"use client";

import { FileText, Folder, HardDrive } from "lucide-react";
import * as React from "react";

import { Breadcrumb } from "@/registry/ui/breadcrumb";
import { BACK, FORWARD, tk } from "@/registry/ui/ui-transition";

interface Node {
  name: string;
  children?: Node[];
}

const tree: Node = {
  children: [
    {
      children: [
        {
          children: [
            {
              children: [
                { name: "hero.png" },
                { name: "logo.svg" },
                { name: "og-image.jpg" },
              ],
              name: "images",
            },
            { name: "favicon.ico" },
          ],
          name: "public",
        },
        {
          children: [
            {
              children: [
                {
                  children: [{ name: "button.tsx" }, { name: "dialog.tsx" }],
                  name: "ui",
                },
                { name: "header.tsx" },
              ],
              name: "components",
            },
            { name: "main.tsx" },
          ],
          name: "src",
        },
        { name: "package.json" },
      ],
      name: "website",
    },
    { children: [{ name: "notes.md" }], name: "drafts" },
  ],
  name: "Projects",
};

const slide = {
  [BACK]: tk("tk-slide", "tk-back"),
  [FORWARD]: tk("tk-slide", "tk-forward"),
  default: "none",
};

export const BreadcrumbDemo = () => {
  const [path, setPath] = React.useState<string[]>(["website", "src"]);

  const trail: Node[] = [tree];
  for (const name of path) {
    const next = trail.at(-1)?.children?.find((child) => child.name === name);
    if (next) {
      trail.push(next);
    }
  }
  const folder = trail.at(-1) ?? tree;

  const open = (name: string) => {
    React.startTransition(() => {
      React.addTransitionType(FORWARD);
      setPath((current) => [...current, name]);
    });
  };

  return (
    <div className="border-border/60 bg-muted/50 rounded-[14px] border p-[3px] flex w-full max-w-md flex-col overflow-hidden">
      <div className="px-2.5 py-1.5">
        <Breadcrumb
          maxItems={3}
          items={trail.map((node, index) => ({
            icon: index === 0 ? <HardDrive /> : undefined,
            id: ["root", ...path.slice(0, index)].join("/"),
            label: node.name,
          }))}
          onNavigate={(_, index) =>
            setPath((current) => current.slice(0, index))
          }
        />
      </div>
      <div className="border-border/60 bg-card text-card-foreground rounded-[10px] border shadow-xs overflow-hidden p-1.5">
        <React.ViewTransition
          key={path.join("/")}
          default="none"
          enter={slide}
          exit={slide}
        >
          <ul className="grid min-h-44 content-start gap-px">
            {folder.children?.map((child) => (
              <li key={child.name}>
                {child.children ? (
                  <button
                    type="button"
                    onClick={() => open(child.name)}
                    className="hover:bg-muted/60 focus-visible:ring-ring/50 flex h-8 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 text-left text-sm outline-none focus-visible:ring-[3px]"
                  >
                    <Folder
                      className="text-muted-foreground size-4"
                      aria-hidden
                    />
                    {child.name}
                    <span className="border-border/60 bg-background text-muted-foreground ms-auto grid h-5 min-w-6 place-items-center rounded-md border px-1.5 text-xs tabular-nums dark:border-transparent dark:bg-white/[0.07]">
                      {child.children.length}
                    </span>
                  </button>
                ) : (
                  <span className="flex h-8 items-center gap-2.5 px-2 text-sm">
                    <FileText
                      className="text-muted-foreground size-4"
                      aria-hidden
                    />
                    {child.name}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </React.ViewTransition>
      </div>
    </div>
  );
};
