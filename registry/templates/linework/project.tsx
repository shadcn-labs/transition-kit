"use client";

import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  PauseIcon,
  PlayIcon,
} from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { Cover } from "@/registry/templates/linework/cover";
import { PROJECTS } from "@/registry/templates/linework/data";
import {
  CELL,
  FOCUS,
  Footer,
  HEADING,
  Header,
  PageLink,
  Row,
  Title,
} from "@/registry/templates/linework/layout";

export const LineProject = ({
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
        <Header current="work" />
        <main>
          <Title as="h1" title="Not here">
            This project has moved or never existed.
          </Title>
        </main>
        <Footer />
      </>
    );
  }
  const next = PROJECTS[(index + 1) % PROJECTS.length];
  const PlayStateIcon = playing ? PauseIcon : PlayIcon;
  const facts = [
    { label: "Year", value: project.year },
    { label: "Role", value: project.role },
    { label: "Built with", value: project.stack },
  ];

  return (
    <>
      <Header current="work" />
      <main key={slug}>
        <Title as="h1" title={project.title}>
          {project.line}
        </Title>
        <Row>
          <dl className="bg-border grid gap-px sm:grid-cols-2">
            {facts.map(({ label, value }) => (
              <div key={label} className={cn(CELL, "bg-background py-5")}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
            <div className="bg-background divide-border grid grid-cols-2 divide-x">
              {[
                { href: project.site, label: "Visit" },
                { href: project.repo, label: "Code" },
              ].map(({ href, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className={cn(
                    "hover:bg-foreground hover:text-background flex items-center justify-center gap-1.5 py-5 transition-colors",
                    FOCUS
                  )}
                >
                  {label}
                  <ArrowUpRightIcon aria-hidden className="size-4" />
                </a>
              ))}
            </div>
          </dl>
        </Row>
        <Row>
          <div className="p-4 sm:p-8">
            <Cover
              alt={`${project.title} on screen`}
              cover={project.cover}
              playing={playing}
              eager
              className="ring-border rounded-lg ring-1"
            />
          </div>
          <button
            type="button"
            onClick={() => setPlaying(!playing)}
            className={cn(
              "bg-background border-border hover:bg-muted absolute right-7 bottom-7 flex h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors sm:right-12 sm:bottom-12",
              FOCUS
            )}
          >
            <PlayStateIcon aria-hidden className="size-4" />
            {playing ? "Pause" : "Play"}
          </button>
        </Row>
        {project.story.map(({ body, title }) => (
          <Row
            key={title}
            className={cn(
              CELL,
              "grid gap-x-8 gap-y-2 py-9 sm:grid-cols-[10rem_1fr]"
            )}
          >
            <h2 className="font-medium">{title}</h2>
            <p className="text-muted-foreground text-lg leading-relaxed text-pretty">
              {body}
            </p>
          </Row>
        ))}
        <Row aria-label="Results">
          <ul className="bg-border grid gap-px sm:grid-cols-3">
            {project.results.map(({ after, before, label, unit }) => (
              <li key={label} className="bg-background px-4 py-6 sm:px-8">
                <p className="text-muted-foreground text-sm">{label}</p>
                <p className={cn(HEADING, "mt-2 text-3xl tabular-nums")}>
                  {after}
                  {unit}
                </p>
                <p className="text-muted-foreground mt-1 text-sm tabular-nums">
                  Was {before}
                  {unit}
                </p>
              </li>
            ))}
          </ul>
        </Row>
        <Row>
          <PageLink
            page={`work/${next.slug}`}
            className={cn(
              CELL,
              "group hover:bg-muted/50 flex items-center justify-between gap-6 py-8 transition-colors",
              FOCUS
            )}
          >
            <span>
              <span className="text-muted-foreground block">Next</span>
              <span className={cn(HEADING, "text-2xl sm:text-3xl")}>
                {next.title}
              </span>
            </span>
            <ArrowRightIcon
              aria-hidden
              className="size-5 shrink-0 transition-transform group-hover:translate-x-1"
            />
          </PageLink>
        </Row>
      </main>
      <Footer />
    </>
  );
};
