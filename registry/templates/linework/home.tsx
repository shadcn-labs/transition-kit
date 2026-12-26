"use client";

import { ArrowRightIcon, CheckIcon, CopyIcon } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { Cards } from "@/registry/templates/linework/card";
import {
  JOBS,
  LINKS,
  PERSON,
  PROJECTS,
  STACK,
} from "@/registry/templates/linework/data";
import { Graph } from "@/registry/templates/linework/graph";
import { BrandIcon } from "@/registry/templates/linework/icons";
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

const CONTACT =
  "text-muted-foreground hover:text-foreground hover:bg-muted/50 flex h-14 cursor-pointer items-center justify-center gap-2 transition-colors";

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
    <button
      type="button"
      onClick={copy}
      className={cn(CONTACT, "bg-background hover:bg-muted", FOCUS)}
    >
      <Icon aria-hidden className="size-3.5" />
      <span aria-live="polite">{copied ? "Copied" : "Copy email"}</span>
    </button>
  );
};

export const LineHome = () => (
  <>
    <Header />
    <main>
      <Row className={cn(CELL, "pt-16 pb-12 sm:pt-24 sm:pb-16")}>
        <div className="flex items-center gap-5">
          <img
            src={PERSON.photo}
            alt=""
            className="size-16 rounded-full object-cover sm:size-20"
          />
          <div>
            <h1 className={cn(HEADING, "text-3xl sm:text-4xl")}>
              {PERSON.name}
            </h1>
            <p className="text-muted-foreground mt-1 text-lg">
              {PERSON.role}, {PERSON.city}
            </p>
          </div>
        </div>
        <p className="mt-8 max-w-2xl text-lg leading-relaxed text-pretty sm:text-xl sm:leading-relaxed">
          {PERSON.intro}
        </p>
      </Row>
      <Row className="bg-border grid grid-cols-2 gap-px sm:grid-cols-4">
        {LINKS.map(({ href, label }) => (
          <a
            key={label}
            href={href}
            target="_blank"
            rel="noreferrer"
            className={cn(CONTACT, "bg-background hover:bg-muted", FOCUS)}
          >
            {label}
          </a>
        ))}
        <CopyEmail />
      </Row>
      <Row aria-label="Contributions">
        <Graph />
      </Row>
      <Title title="Experience">Eight years, three teams.</Title>
      <Row>
        <ul className="divide-border divide-y">
          {JOBS.map(({ company, period, role, summary }) => (
            <li
              key={company}
              className={cn(
                CELL,
                "grid gap-x-8 gap-y-1 py-6 sm:grid-cols-[8rem_1fr]"
              )}
            >
              <span className="text-muted-foreground tabular-nums">
                {period}
              </span>
              <div>
                <h3 className="font-medium">
                  {role}, {company}
                </h3>
                <p className="text-muted-foreground mt-1 text-pretty">
                  {summary}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </Row>
      <Title title="Work">A few recent projects.</Title>
      <Row>
        <Cards projects={PROJECTS.slice(0, 4)} />
      </Row>
      <Row>
        <PageLink page="work" className={cn(CONTACT, "group", FOCUS)}>
          All work
          <ArrowRightIcon
            aria-hidden
            className="size-4 transition-transform group-hover:translate-x-0.5"
          />
        </PageLink>
      </Row>
      <Title title="Tools">What I use most days.</Title>
      <Row>
        <ul className="bg-border grid grid-cols-2 gap-px sm:grid-cols-4">
          {STACK.map(({ icon, label }) => (
            <li
              key={icon}
              className="bg-background flex h-16 items-center gap-3 px-4 sm:px-8"
            >
              <BrandIcon name={icon} className="size-4.5" />
              {label}
            </li>
          ))}
        </ul>
      </Row>
    </main>
    <Footer />
  </>
);
