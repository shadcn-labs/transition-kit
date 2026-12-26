"use client";

import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { PROJECTS } from "@/registry/templates/architecture-studio/data";
import type { Project } from "@/registry/templates/architecture-studio/data";
import { Drawing } from "@/registry/templates/architecture-studio/drawing";
import {
  FOCUS,
  Footer,
  GUTTER,
  Header,
  StudioLink,
  TITLE,
} from "@/registry/templates/architecture-studio/layout";
import { Model } from "@/registry/templates/architecture-studio/model";

const VIEWS = ["plan", "model", "photo"] as const;
type View = (typeof VIEWS)[number];

/** Columns of twelve, and the metres each drawing shows. */
const PLOTS: Record<string, { column: string; span: number }> = {
  "board-house": { column: "md:col-span-5", span: 27 },
  "gum-court": { column: "md:col-span-4", span: 25 },
  "north-block": { column: "md:col-span-7", span: 41 },
  "quiet-hall": { column: "md:col-span-4", span: 25 },
  "villa-sal": { column: "md:col-span-4", span: 25 },
};
const ORDER = [
  "north-block",
  "board-house",
  "gum-court",
  "villa-sal",
  "quiet-hall",
];
const SHOWN = ORDER.flatMap(
  (id) => PROJECTS.find((project) => project.id === id) ?? []
);

const Photo = ({ project }: { project: Project }) => {
  const drawn = useMotionValue(0);
  const built = useMotionValue(0);

  React.useEffect(() => {
    const steps = [
      animate(drawn, 1, { duration: 0.8 }),
      animate(built, 1, { delay: 0.5, duration: 1.1, ease: [0.5, 0, 0.2, 1] }),
    ];
    return () => {
      for (const step of steps) {
        step.stop();
      }
    };
  }, [built, drawn]);

  return (
    <motion.span
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      className="absolute inset-0 block overflow-hidden"
    >
      <Drawing src={project.image} alt="" drawn={drawn} built={built} />
    </motion.span>
  );
};

/** Every building at one scale. The same drawings stand up from plan to model to photo. */
export const ArchitectureProjects = () => {
  const reduced = useReducedMotion();
  const [view, setView] = React.useState<View>("plan");
  const [hovered, setHovered] = React.useState<string | null>(null);
  const tilt = useMotionValue(0);
  const [shown, setShown] = React.useState(0);
  useMotionValueEvent(tilt, "change", setShown);

  const intro = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = React.useCallback(
    (next: View) => {
      clearTimeout(intro.current ?? 0);
      setView(next);
      animate(tilt, next === "plan" ? 0 : 1, {
        duration: reduced ? 0 : 1.3,
        ease: [0.6, 0, 0.2, 1],
      });
    },
    [reduced, tilt]
  );

  React.useEffect(() => {
    intro.current = setTimeout(() => show("model"), 1500);
    return () => clearTimeout(intro.current ?? 0);
  }, [show]);

  return (
    <>
      <Header current="projects" />
      <main className={cn("pt-14 md:pt-20", GUTTER)}>
        <h1 className={TITLE}>Projects</h1>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 pt-8 pb-5">
          <p className="max-w-sm text-lg leading-tight font-medium tracking-tight text-pretty">
            Five buildings on one sheet, all at the same scale. The red figure
            is 1.75 metres tall.
          </p>
          <div
            role="group"
            aria-label="Show as"
            className="bg-muted flex rounded-full p-1 text-sm font-medium"
          >
            {VIEWS.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={view === option}
                onClick={() => show(option)}
                className={cn(
                  "relative cursor-pointer rounded-full px-4 py-1.5 capitalize",
                  FOCUS
                )}
              >
                {view === option && (
                  <motion.span
                    layoutId="view"
                    className="bg-background absolute inset-0 rounded-full"
                  />
                )}
                <span className="relative">{option}</span>
              </button>
            ))}
          </div>
        </div>
        <ul className="grid gap-px border border-[#142019]/15 bg-[#142019]/15 md:grid-cols-12">
          {SHOWN.map((project) => {
            const { column, span } = PLOTS[project.id];
            const active = hovered === project.id;
            return (
              <li
                key={project.id}
                className={cn("bg-[#f4f5f1]", column)}
                onPointerEnter={() => setHovered(project.id)}
                onPointerLeave={() => setHovered(null)}
                onFocus={() => setHovered(project.id)}
                onBlur={() => setHovered(null)}
              >
                <StudioLink
                  page={`projects/${project.id}`}
                  className={cn(
                    "group relative flex h-[24rem] flex-col justify-between overflow-hidden p-4 md:h-[31rem] md:p-5",
                    FOCUS
                  )}
                >
                  <span
                    aria-hidden
                    className="absolute inset-0 [background-image:linear-gradient(#142019_1px,transparent_1px),linear-gradient(90deg,#142019_1px,transparent_1px)] bg-[size:1.75rem_1.75rem] opacity-[0.06]"
                  />
                  <span className="absolute inset-0 grid place-items-center">
                    <motion.span
                      className="block"
                      animate={{ scale: active ? 1.04 : 1 }}
                      style={{ width: `calc(${span} * var(--metre))` }}
                    >
                      <Model
                        blocks={project.blocks}
                        trees={project.trees}
                        span={span}
                        aspect={0.8}
                        tilt={shown}
                        rise={shown}
                        apart={0}
                        person
                        className="block w-full"
                      />
                    </motion.span>
                  </span>
                  <AnimatePresence>
                    {view === "photo" && (
                      <Photo key="photo" project={project} />
                    )}
                  </AnimatePresence>
                  <span
                    aria-hidden
                    className={cn(
                      "absolute inset-0 bg-[linear-gradient(rgb(0_0_0/0.55),transparent_35%,transparent_70%,rgb(0_0_0/0.55))] transition-opacity duration-500",
                      view !== "photo" && "opacity-0"
                    )}
                  />
                  <span
                    className={cn(
                      "relative flex items-start justify-between gap-4 transition-colors duration-500",
                      view === "photo" &&
                        "text-white [text-shadow:0_1px_12px_rgb(0_0_0/0.65)]"
                    )}
                  >
                    <span className="text-2xl leading-none font-medium tracking-[-0.04em] md:text-3xl">
                      {project.name}
                    </span>
                    <span className="text-sm tabular-nums">{project.year}</span>
                  </span>
                  <span
                    className={cn(
                      "relative flex items-end justify-between gap-4 text-sm transition-colors duration-500",
                      view === "photo" &&
                        "text-white [text-shadow:0_1px_12px_rgb(0_0_0/0.65)]"
                    )}
                  >
                    <span>{project.detail}</span>
                    <span className="font-mono text-xs text-[var(--pencil)]">
                      {view === "photo" ? "" : project.width}
                    </span>
                  </span>
                </StudioLink>
              </li>
            );
          })}
        </ul>
      </main>
      <Footer
        action="See how we work"
        page="studio"
        title="Six people drew all of them."
      />
    </>
  );
};
