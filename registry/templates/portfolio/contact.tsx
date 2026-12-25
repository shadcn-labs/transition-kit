"use client";

import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { TideCalendar } from "@/registry/templates/portfolio/calendar";
import { PERSON } from "@/registry/templates/portfolio/data";
import { FooterLine } from "@/registry/templates/portfolio/footer";
import { EASE, FOCUS, Header } from "@/registry/templates/portfolio/layout";
import { Tide } from "@/registry/templates/portfolio/tide";

const Email = () => {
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

  return (
    <>
      <button
        type="button"
        onClick={copy}
        aria-label={`Copy ${PERSON.email}`}
        className={cn(
          "mt-3 grid w-fit max-w-full cursor-pointer overflow-hidden rounded-md pb-[0.12em] text-left text-[clamp(2.1rem,9.4vw,10rem)] leading-none font-medium tracking-[-0.055em]",
          FOCUS
        )}
      >
        <AnimatePresence initial={false}>
          <motion.span
            key={copied ? "copied" : "email"}
            initial={{ y: "105%" }}
            animate={{ y: "0%" }}
            exit={{ y: "-105%" }}
            transition={{ duration: 0.5, ease: EASE }}
            className="col-start-1 row-start-1"
          >
            {copied ? "Copied" : PERSON.email}
          </motion.span>
        </AnimatePresence>
      </button>
      <span role="status" className="sr-only">
        {copied ? "Email address copied" : ""}
      </span>
    </>
  );
};

export const PortfolioContact = () => (
  <>
    <Header current="contact" />
    <main className="px-4 pt-16 md:px-6 md:pt-24">
      <h1 className="text-muted-foreground text-sm">
        Write to {PERSON.name}. Press to copy.
      </h1>
      <Email />
      <div className="pt-14 md:pt-20">
        <TideCalendar />
      </div>
    </main>
    <footer className="relative mt-auto flex h-[24rem] flex-col justify-end px-4 pb-24 md:px-6">
      <Tide level={0.36} />
      <FooterLine className="text-white" />
    </footer>
  </>
);
