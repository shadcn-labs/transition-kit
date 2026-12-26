"use client";

import { ArrowUpRightIcon, PauseIcon, PlayIcon } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { Tool } from "@/registry/templates/dev-portfolio/card";
import { Cover } from "@/registry/templates/dev-portfolio/cover";
import { PROJECTS } from "@/registry/templates/dev-portfolio/data";
import { History } from "@/registry/templates/dev-portfolio/history";
import { BrandIcon } from "@/registry/templates/dev-portfolio/icons";
import {
  BUTTON,
  DISPLAY,
  DevLink,
  FOCUS,
  Footer,
  Header,
  PRIMARY,
  Title,
  WRAP,
} from "@/registry/templates/dev-portfolio/layout";

export const DevProject = ({
  slug,
}: {
  /** The project's `slug` in data.ts, from your route. */
  slug: string;
}) => {
  const [playing, setPlaying] = React.useState(false);
  const index = PROJECTS.findIndex((entry) => entry.slug === slug);
  const project = PROJECTS[index];

  if (!project) {
    return (
      <>
        <Header current="projects" />
        <main className={cn(WRAP, "py-24")}>
          <h1 className={"text-5xl font-semibold tracking-[-0.045em]"}>
            No project here
          </h1>
          <DevLink page="projects" className={cn(BUTTON, "mt-8", FOCUS)}>
            All projects
          </DevLink>
        </main>
        <Footer />
      </>
    );
  }
  const next = PROJECTS[(index + 1) % PROJECTS.length];
  const PlayStateIcon = playing ? PauseIcon : PlayIcon;

  return (
    <>
      <Header current="projects" />
      <main key={slug} className={cn(WRAP, "pt-14 sm:pt-20")}>
        <h1
          className={cn(
            DISPLAY,
            "text-[clamp(3rem,12vw,10rem)] leading-[0.85] break-words"
          )}
        >
          {project.title}
        </h1>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <p className="max-w-xl text-2xl leading-snug font-medium tracking-[-0.025em] text-pretty">
            {project.description}
          </p>
          <div className="flex gap-2">
            <a
              href={project.site}
              target="_blank"
              rel="noreferrer"
              className={cn(PRIMARY, FOCUS)}
            >
              Visit
              <ArrowUpRightIcon aria-hidden className="size-4" />
            </a>
            <a
              href={project.repo}
              target="_blank"
              rel="noreferrer"
              className={cn(BUTTON, FOCUS)}
            >
              <BrandIcon name="github" className="size-4" />
              Code
            </a>
          </div>
        </div>
        <div className="relative mt-12">
          <Cover
            alt={`${project.title} on screen`}
            cover={project.cover}
            playing={playing}
            eager
            className="rounded-2xl"
          />
          <button
            type="button"
            onClick={() => setPlaying(!playing)}
            className={cn(
              BUTTON,
              "bg-background absolute right-3 bottom-3 sm:right-5 sm:bottom-5",
              FOCUS
            )}
          >
            <PlayStateIcon aria-hidden className="size-4" />
            {playing ? "Pause" : "Play"}
          </button>
        </div>
        <ul className="flex flex-wrap gap-x-8 gap-y-3 pt-6">
          {project.stack.map((skill) => (
            <li key={skill}>
              <Tool skill={skill} />
            </li>
          ))}
        </ul>
        <section className="pt-24 sm:pt-32">
          <Title title="How it was built">
            The commits that mattered, in order.
          </Title>
          <div className="pt-14 md:pl-[16.67%]">
            <History commits={project.commits} />
          </div>
        </section>
        <DevLink
          page={`projects/${next.slug}`}
          className={cn(
            "group mt-24 flex items-end justify-between gap-6 rounded-2xl bg-[var(--commit)] p-6 text-[var(--on-commit)] sm:p-10",
            FOCUS
          )}
        >
          <span className="min-w-0">
            <span className="block font-medium">Next project</span>
            <span
              className={cn(
                DISPLAY,
                "block text-[clamp(2.25rem,9vw,7rem)] leading-[0.95]"
              )}
            >
              {next.title}
            </span>
          </span>
          <ArrowUpRightIcon
            aria-hidden
            className="size-8 shrink-0 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1"
          />
        </DevLink>
      </main>
      <Footer />
    </>
  );
};
