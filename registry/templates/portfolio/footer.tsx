"use client";

import { ArrowUpRightIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { PERSON, SOCIALS } from "@/registry/templates/portfolio/data";
import {
  DISPLAY,
  FOCUS,
  PortfolioLink,
} from "@/registry/templates/portfolio/layout";
import { Tide } from "@/registry/templates/portfolio/tide";

export const FooterLine = ({ className }: { className?: string }) => (
  <div
    className={cn(
      "relative z-10 flex flex-wrap items-center justify-between gap-4 text-sm",
      className
    )}
  >
    <span>{PERSON.name}</span>
    <div className="flex gap-5">
      {SOCIALS.map(({ href, label }) => (
        <a
          key={label}
          href={href}
          className={cn(
            "inline-flex items-center gap-0.5 rounded-sm underline-offset-4 hover:underline",
            FOCUS
          )}
        >
          {label}
          <ArrowUpRightIcon aria-hidden className="size-3.5" />
        </a>
      ))}
    </div>
  </div>
);

/** Ends a page with a half-sunken link to the next one. */
export const Footer = ({
  label,
  page,
  title,
}: {
  label: string;
  page: string;
  title: string;
}) => (
  <footer className="relative mt-12 flex min-h-[34rem] flex-col px-4 pt-10 pb-24 md:mt-16 md:h-[76svh] md:px-6">
    <PortfolioLink
      page={page}
      className={cn(
        "mt-auto mb-auto flex w-fit max-w-full flex-col gap-3 rounded-md",
        FOCUS
      )}
    >
      <span className="text-muted-foreground text-sm">{label}</span>
      <span data-wet className={cn("block", DISPLAY)}>
        {title}
      </span>
    </PortfolioLink>
    <Tide level={0.48} />
    <FooterLine className="text-white" />
  </footer>
);
