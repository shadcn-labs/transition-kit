"use client";

import { ArrowUpRightIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Cover, usePlayOnHover } from "@/registry/templates/linework/cover";
import type { Project } from "@/registry/templates/linework/data";
import { FOCUS, PageLink } from "@/registry/templates/linework/layout";

const Card = ({ project }: { project: Project }) => {
  const { handlers, playing } = usePlayOnHover();
  return (
    <li {...handlers} className="bg-background">
      <PageLink
        page={`work/${project.slug}`}
        className={cn("group flex h-full flex-col p-4 sm:p-8", FOCUS)}
      >
        <Cover
          alt=""
          cover={project.cover}
          playing={playing}
          className="ring-border rounded-lg ring-1"
        />
        <span className="mt-5 flex items-center justify-between">
          <span className="text-lg font-medium">{project.title}</span>
          <ArrowUpRightIcon
            aria-hidden
            className="text-muted-foreground group-hover:text-foreground size-4 transition-[color,translate] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </span>
        <span className="text-muted-foreground mt-1 text-pretty">
          {project.line}
        </span>
      </PageLink>
    </li>
  );
};

/** Projects two by two, split by single lines. */
export const Cards = ({ projects }: { projects: Project[] }) => (
  <ul className="bg-border grid gap-px sm:grid-cols-2">
    {projects.map((project) => (
      <Card key={project.slug} project={project} />
    ))}
  </ul>
);
