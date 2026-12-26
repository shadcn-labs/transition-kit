"use client";

import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useScroll,
  useTransform,
} from "motion/react";
import type { MotionValue } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import {
  PROJECTS,
  STATEMENT,
  STUDIO,
} from "@/registry/templates/architecture-studio/data";
import type { Project } from "@/registry/templates/architecture-studio/data";
import { Drawing } from "@/registry/templates/architecture-studio/drawing";
import {
  EASE,
  FOCUS,
  Footer,
  GUTTER,
  Header,
  StudioLink,
} from "@/registry/templates/architecture-studio/layout";

const HERO_FOCUS: [number, number] = [0.45, 0.5];

const Hero = () => {
  const ref = React.useRef<HTMLElement>(null);
  const [ready, setReady] = React.useState(false);
  const drawn = useMotionValue(0);
  const built = useMotionValue(0);
  const start = React.useCallback(() => setReady(true), []);

  React.useEffect(() => {
    if (!ready) {
      return;
    }
    const steps = [
      animate(drawn, 1, { duration: 1.5, ease: "easeInOut" }),
      animate(built, 1, { delay: 1.15, duration: 1.7, ease: [0.5, 0, 0.2, 1] }),
    ];
    return () => {
      for (const step of steps) {
        step.stop();
      }
    };
  }, [built, drawn, ready]);

  const { scrollYProgress } = useScroll({
    offset: ["start start", "end start"],
    target: ref,
  });
  const drift = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const rise = useTransform(scrollYProgress, [0, 1], ["0%", "-35%"]);

  return (
    <section
      ref={ref}
      className="relative h-svh min-h-[34rem] overflow-hidden text-white"
    >
      <motion.div
        className="absolute inset-0 motion-reduce:!transform-none"
        style={{ y: drift }}
      >
        <Drawing
          src={PROJECTS[0].image}
          alt={PROJECTS[0].alt}
          fetchPriority="high"
          drawn={drawn}
          built={built}
          focus={HERO_FOCUS}
          onReady={start}
          className="object-[45%_50%]"
        />
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: ready ? 1 : 0 }}
          transition={{ delay: 1.6, duration: 0.8 }}
          className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/60"
        />
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: ready ? 1 : 0 }}
        transition={{ delay: 2, duration: 0.6 }}
        className="relative"
      >
        <Header light />
      </motion.div>

      <motion.div
        style={{ y: rise }}
        className={cn(
          "motion-reduce:!transform-none absolute inset-x-0 bottom-0 flex flex-col-reverse gap-x-8 pb-5 md:flex-row md:items-end md:justify-between md:pb-7",
          GUTTER
        )}
      >
        <h1 className="-mb-[0.06em] overflow-hidden pr-[0.05em] pb-[0.2em] text-[clamp(6rem,27vw,25rem)] leading-[0.76] font-medium tracking-[-0.07em]">
          <motion.span
            className="block"
            initial={{ y: "140%" }}
            animate={{ y: ready ? "0%" : "140%" }}
            transition={{ delay: 1.7, duration: 1, ease: EASE }}
          >
            {STUDIO.name}
          </motion.span>
        </h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: ready ? 1 : 0 }}
          transition={{ delay: 2.2, duration: 0.6 }}
          className="mb-8 max-w-[17rem] text-lg leading-tight font-medium tracking-tight text-pretty md:mb-3 md:text-xl"
        >
          {STUDIO.tagline}
        </motion.p>
      </motion.div>
    </section>
  );
};

const Word = ({
  children,
  progress,
  range,
}: {
  children: string;
  progress: MotionValue<number>;
  range: [number, number];
}) => {
  const opacity = useTransform(progress, range, [0.2, 1]);
  return (
    <motion.span style={{ opacity }} className="motion-reduce:!opacity-100">
      {children}{" "}
    </motion.span>
  );
};

const Statement = () => {
  const ref = React.useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({
    offset: ["start 85%", "end 45%"],
    target: ref,
  });
  const words = STATEMENT.split(" ");

  return (
    <section className={cn("pt-28 pb-24 md:pt-48 md:pb-40", GUTTER)}>
      <p
        ref={ref}
        className="text-[clamp(1.75rem,4.6vw,4.75rem)] leading-[1.04] font-medium tracking-[-0.045em] text-pretty"
      >
        {words.map((word, index) => (
          <Word
            // oxlint-disable-next-line react/no-array-index-key -- fixed text, words repeat
            key={index}
            progress={scrollYProgress}
            range={[index / words.length, (index + 1) / words.length]}
          >
            {word}
          </Word>
        ))}
      </p>
    </section>
  );
};

const ProjectPhoto = ({
  project,
  onActive,
}: {
  project: Project;
  onActive: (id: string) => void;
}) => {
  const ref = React.useRef<HTMLElement>(null);
  const centred = useInView(ref, { margin: "-50% 0px -50% 0px" });
  const { scrollYProgress } = useScroll({
    offset: ["start end", "end start"],
    target: ref,
  });
  const drawn = useTransform(scrollYProgress, [0, 0.24], [0, 1]);
  const built = useTransform(scrollYProgress, [0.2, 0.5], [0, 1]);
  const measured = useTransform(scrollYProgress, [0.1, 0.45], [0, 1]);

  React.useEffect(() => {
    if (centred) {
      onActive(project.id);
    }
  }, [centred, onActive, project.id]);

  return (
    <article ref={ref}>
      <div
        aria-hidden
        className="text-muted-foreground mb-2 flex items-center gap-2 font-mono text-[11px]"
      >
        <motion.span
          style={{ scaleX: measured }}
          className="h-2 flex-1 origin-right border-l bg-[linear-gradient(var(--border),var(--border))] bg-[length:100%_1px] bg-center bg-no-repeat"
        />
        {project.width}
        <motion.span
          style={{ scaleX: measured }}
          className="h-2 flex-1 origin-left border-r bg-[linear-gradient(var(--border),var(--border))] bg-[length:100%_1px] bg-center bg-no-repeat"
        />
      </div>
      <StudioLink
        page={`projects/${project.id}`}
        aria-label={project.name}
        className={cn("block", FOCUS)}
      >
        <span
          className="bg-muted relative block overflow-hidden"
          style={{ aspectRatio: project.ratio }}
        >
          <Drawing
            src={project.image}
            alt={project.alt}
            loading="lazy"
            drawn={drawn}
            built={built}
          />
        </span>
      </StudioLink>
      <div className="mt-3 flex items-baseline justify-between gap-6 text-sm">
        <h3 className="text-lg font-medium tracking-tight md:sr-only">
          {project.name}
        </h3>
        <p className="text-muted-foreground max-w-xs max-md:hidden">
          {project.note}
        </p>
        <p className="text-muted-foreground shrink-0 text-right tabular-nums">
          {project.detail}
        </p>
      </div>
    </article>
  );
};

const Projects = () => {
  const [active, setActive] = React.useState(PROJECTS[0].id);

  return (
    <section
      aria-labelledby="projects-title"
      className={cn("grid gap-x-8 pb-28 md:grid-cols-12 md:pb-48", GUTTER)}
    >
      <div className="md:col-span-5">
        <div className="md:sticky md:top-0 md:flex md:h-svh md:flex-col md:justify-between md:py-8">
          <h2
            id="projects-title"
            className="text-muted-foreground pb-8 text-sm"
          >
            Selected projects
          </h2>
          <ol className="hidden md:block">
            {PROJECTS.map(({ id, name, year }) => {
              const current = id === active;
              return (
                <li key={id}>
                  <StudioLink
                    page={`projects/${id}`}
                    className={cn(
                      "group flex w-fit items-start gap-2 rounded-sm text-[clamp(2rem,4vw,4rem)] leading-[1.08] font-medium tracking-[-0.05em] transition-opacity duration-300",
                      current ? "opacity-100" : "opacity-25 hover:opacity-60",
                      FOCUS
                    )}
                  >
                    {name}
                    <motion.span
                      initial={false}
                      animate={{
                        opacity: current ? 1 : 0,
                        x: current ? 0 : -8,
                      }}
                      className="mt-[0.7em] text-xs leading-none tracking-normal tabular-nums"
                    >
                      {year}
                    </motion.span>
                  </StudioLink>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      <div className="flex flex-col gap-14 md:col-span-7 md:gap-28 md:pt-8">
        {PROJECTS.map((project) => (
          <ProjectPhoto
            key={project.id}
            project={project}
            onActive={setActive}
          />
        ))}
      </div>
    </section>
  );
};

export const ArchitectureHome = () => (
  <>
    <main>
      <Hero />
      <Statement />
      <Projects />
    </main>
    <Footer
      action="Draw your rooms"
      page="contact"
      title="Have a plot, or an old house?"
    />
  </>
);
