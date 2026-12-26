"use client";

import { ArrowRightIcon, CheckIcon, CopyIcon } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import {
  CARDS,
  ProjectCard,
  Tool,
} from "@/registry/templates/dev-portfolio/card";
import { City } from "@/registry/templates/dev-portfolio/city";
import {
  JOBS,
  LINKS,
  PERSON,
  PROJECTS,
  SKILL_ORDER,
  WEEKS,
  weekOf,
} from "@/registry/templates/dev-portfolio/data";
import type { Job } from "@/registry/templates/dev-portfolio/data";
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

const Role = () => {
  const [index, setIndex] = React.useState(0);
  const reduced = useReducedMotion();

  React.useEffect(() => {
    if (reduced) {
      return;
    }
    const timer = setInterval(
      () => setIndex((current) => (current + 1) % PERSON.roles.length),
      3200
    );
    return () => clearInterval(timer);
  }, [reduced]);

  return (
    <p className="text-muted-foreground relative h-8 text-xl">
      <span className="sr-only">{PERSON.roles.join(", ")}</span>
      <AnimatePresence initial={false}>
        <motion.span
          key={index}
          aria-hidden
          initial={{ filter: "blur(4px)", opacity: 0, y: 12 }}
          animate={{ filter: "blur(0px)", opacity: 1, y: 0 }}
          exit={{ filter: "blur(4px)", opacity: 0, y: -12 }}
          className="absolute left-0 whitespace-nowrap"
        >
          {PERSON.roles[index]}
        </motion.span>
      </AnimatePresence>
    </p>
  );
};

const CopyEmail = () => {
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(PERSON.email);
      setCopied(true);
    } catch {
      window.location.href = `mailto:${PERSON.email}`;
    }
  };
  const Icon = copied ? CheckIcon : CopyIcon;

  return (
    <button type="button" onClick={copy} className={cn(PRIMARY, FOCUS)}>
      <Icon aria-hidden className="size-3.5" />
      <span aria-live="polite">{copied ? "Copied" : "Copy email"}</span>
    </button>
  );
};

const Experience = ({
  job,
  onPoint,
}: {
  job: Job;
  onPoint: (job: Job | null) => void;
}) => (
  <li>
    <button
      type="button"
      aria-label={`${job.role} at ${job.company}, ${job.period}. Show these weeks in the graph.`}
      onPointerEnter={() => onPoint(job)}
      onPointerLeave={() => onPoint(null)}
      onFocus={() => onPoint(job)}
      onBlur={() => onPoint(null)}
      className={cn(
        "group hover:bg-muted/70 grid w-full items-baseline gap-x-6 gap-y-1 rounded-xl px-4 py-4 text-left transition-colors sm:-mx-4 sm:w-[calc(100%+2rem)] sm:grid-cols-[14rem_1fr_auto]",
        FOCUS
      )}
    >
      <span className="flex items-center gap-3 text-xl font-semibold tracking-[-0.025em]">
        <span
          aria-hidden
          className="size-3 rounded-[3px] bg-[var(--cell-0)] transition-[background-color,rotate] duration-500 group-hover:rotate-90 group-hover:bg-[var(--commit)] group-focus-visible:bg-[var(--commit)]"
        />
        {job.company}
      </span>
      <span className="text-muted-foreground text-pretty">
        <span className="text-foreground font-medium">{job.role}.</span>{" "}
        {job.summary}
      </span>
      <span className="text-muted-foreground text-sm tabular-nums">
        {job.period}
      </span>
    </button>
  </li>
);

export const DevHome = () => {
  const [job, setJob] = React.useState<Job | null>(null);
  const range = React.useMemo<[number, number] | null>(
    () =>
      job && [
        Math.max(weekOf(job.from), 0),
        job.to ? weekOf(job.to) : WEEKS - 1,
      ],
    [job]
  );

  return (
    <>
      <Header />
      <main className={WRAP}>
        <section className="pt-14 sm:pt-20">
          <h1
            className={cn(
              DISPLAY,
              "text-[clamp(4rem,15.5vw,11.25rem)] leading-[0.8]"
            )}
          >
            {PERSON.name}
          </h1>
          <div className="mt-10 grid gap-x-6 gap-y-8 md:grid-cols-12">
            <div className="md:col-span-4">
              <Role />
            </div>
            <div className="md:col-span-8">
              <p className="max-w-2xl text-2xl leading-snug font-medium tracking-[-0.025em] text-pretty sm:text-3xl">
                {PERSON.intro}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-2">
                <CopyEmail />
                {LINKS.map(({ href, icon, label }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={label}
                    className={cn(BUTTON, "w-10 justify-center px-0", FOCUS)}
                  >
                    <BrandIcon name={icon} className="size-4.5" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </section>
        <section aria-label="Skills" className="pt-16 sm:pt-24">
          <ul className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
            {SKILL_ORDER.map((skill) => (
              <li key={skill}>
                <Tool skill={skill} />
              </li>
            ))}
          </ul>
        </section>
        <section className="pt-24 sm:pt-36">
          <Title title="Experience">
            A year of commits. Point at a job to light up its weeks.
          </Title>
          <div className="pt-6">
            <City range={range} />
          </div>
          <ul className="grid pt-4 max-sm:-mx-4">
            {JOBS.map((entry) => (
              <Experience key={entry.company} job={entry} onPoint={setJob} />
            ))}
          </ul>
        </section>
        <section className="pt-24 sm:pt-36">
          <Title title="Selected work">
            Five things I built this year, told one commit at a time.
          </Title>
          <div className={cn(CARDS, "pt-8")}>
            {PROJECTS.slice(0, 5).map((project, index) => (
              <div
                key={project.slug}
                className={cn(index === 0 && "sm:col-span-2")}
              >
                <ProjectCard project={project} wide={index === 0} />
              </div>
            ))}
          </div>
          <DevLink page="projects" className={cn(BUTTON, "mt-12", FOCUS)}>
            All projects
            <ArrowRightIcon aria-hidden className="size-4" />
          </DevLink>
        </section>
      </main>
      <Footer />
    </>
  );
};
