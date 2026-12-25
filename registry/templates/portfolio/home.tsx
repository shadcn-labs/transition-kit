"use client";

import { useScroll, useTransform } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { HEADLINE } from "@/registry/templates/portfolio/data";
import { Footer } from "@/registry/templates/portfolio/footer";
import { DISPLAY, Header } from "@/registry/templates/portfolio/layout";
import { SeriesStage } from "@/registry/templates/portfolio/scene";
import { Tide } from "@/registry/templates/portfolio/tide";

const Hero = () => {
  const ref = React.useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    offset: ["start start", "end start"],
    target: ref,
  });
  const rise = useTransform(scrollYProgress, [0, 0.75], [0, 1]);

  return (
    <section ref={ref} className="relative flex h-svh min-h-[36rem] flex-col">
      <Header intro />
      <h1
        data-wet
        className={cn("mt-auto px-4 pb-[30svh] md:px-6 md:pb-[24svh]", DISPLAY)}
      >
        {HEADLINE.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </h1>
      <Tide level={0.67} rise={rise} shore />
    </section>
  );
};

export const PortfolioHome = () => (
  <>
    <main>
      <Hero />
      <SeriesStage />
    </main>
    <Footer label="Who took these" page="about" title="About Noa" />
  </>
);
