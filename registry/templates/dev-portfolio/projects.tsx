"use client";

import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { CARDS, ProjectCard } from "@/registry/templates/dev-portfolio/card";
import {
  PROJECTS,
  SKILLS,
  SKILL_ORDER,
} from "@/registry/templates/dev-portfolio/data";
import type { Skill } from "@/registry/templates/dev-portfolio/data";
import { BrandIcon } from "@/registry/templates/dev-portfolio/icons";
import {
  FOCUS,
  Footer,
  Header,
  Title,
  WRAP,
} from "@/registry/templates/dev-portfolio/layout";

const countOf = (skill: Skill) =>
  PROJECTS.filter(({ stack }) => stack.includes(skill)).length;
const USED = SKILL_ORDER.filter((skill) => countOf(skill) > 0);

export const DevProjects = () => {
  const [skill, setSkill] = React.useState<Skill | null>(null);
  const shown = PROJECTS.filter(({ stack }) => !skill || stack.includes(skill));

  return (
    <>
      <Header current="projects" />
      <main className={cn(WRAP, "pt-14 sm:pt-20")}>
        <Title as="h1" title="Projects">
          Pick a tool to see what I made with it.
        </Title>
        <div
          role="group"
          aria-label="Filter by tool"
          className="flex flex-wrap gap-1.5 pt-12"
        >
          {USED.map((entry) => (
            <button
              key={entry}
              type="button"
              aria-pressed={skill === entry}
              onClick={() => setSkill(skill === entry ? null : entry)}
              className={cn(
                "bg-muted hover:bg-[var(--cell-1)] aria-pressed:bg-[var(--commit)] aria-pressed:text-[var(--on-commit)] inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm font-medium whitespace-nowrap transition-colors aria-pressed:[&_svg]:fill-current",
                FOCUS
              )}
            >
              <BrandIcon name={entry} className="size-3.5" />
              {SKILLS[entry]}
              <span className="tabular-nums opacity-65">{countOf(entry)}</span>
            </button>
          ))}
        </div>
        <p role="status" className="sr-only">
          {shown.length} projects shown
        </p>
        <ul className={cn(CARDS, "relative pt-8")}>
          <AnimatePresence initial={false} mode="popLayout">
            {shown.map((project) => (
              <motion.li
                key={project.slug}
                layout
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
              >
                <ProjectCard project={project} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </main>
      <Footer />
    </>
  );
};
