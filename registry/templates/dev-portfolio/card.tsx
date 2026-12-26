"use client";

import { StarIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  Cover,
  usePlayOnHover,
} from "@/registry/templates/dev-portfolio/cover";
import { SKILLS } from "@/registry/templates/dev-portfolio/data";
import type { Project, Skill } from "@/registry/templates/dev-portfolio/data";
import { BrandIcon } from "@/registry/templates/dev-portfolio/icons";
import { DevLink } from "@/registry/templates/dev-portfolio/layout";

export const Tool = ({ skill }: { skill: Skill }) => (
  <span className="inline-flex items-center gap-2 font-medium whitespace-nowrap">
    <BrandIcon name={skill} className="size-4.5" />
    {SKILLS[skill]}
  </span>
);

export const ProjectCard = ({
  project,
  wide = false,
}: {
  project: Project;
  wide?: boolean;
}) => {
  const { handlers, playing } = usePlayOnHover();
  return (
    <article {...handlers} className="group relative">
      <Cover
        alt=""
        cover={project.cover}
        playing={playing}
        className={cn(
          "group-focus-within:ring-ring/50 rounded-2xl group-focus-within:ring-[3px]",
          wide && "sm:aspect-[2/1]"
        )}
      />
      <div className="mt-4 flex items-baseline justify-between gap-4">
        <h3 className="flex items-center gap-2.5 text-xl font-semibold tracking-[-0.025em]">
          <span
            aria-hidden
            className="size-2.5 rounded-[3px] bg-[var(--cell-0)] transition-[background-color,rotate] duration-500 group-focus-within:rotate-90 group-focus-within:bg-[var(--commit)] group-hover:rotate-90 group-hover:bg-[var(--commit)]"
          />
          <DevLink
            page={`projects/${project.slug}`}
            className="outline-none after:absolute after:inset-0"
          >
            {project.title}
          </DevLink>
        </h3>
        <span className="text-muted-foreground inline-flex items-center gap-1 text-sm tabular-nums">
          <StarIcon aria-hidden className="size-3.5" />
          <span className="sr-only">Stars:</span>
          {project.stars.toLocaleString("en-US")}
        </span>
      </div>
      <p className="text-muted-foreground mt-1 max-w-md pl-5 text-pretty">
        {project.description}
      </p>
    </article>
  );
};

export const CARDS = "grid gap-x-6 gap-y-12 sm:grid-cols-2";
