"use client";

import { MoveHorizontalIcon } from "lucide-react";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { PROJECTS } from "@/registry/templates/architecture-studio/data";
import type { Project } from "@/registry/templates/architecture-studio/data";
import { Drawing } from "@/registry/templates/architecture-studio/drawing";
import {
  Footer,
  GUTTER,
  HEADING,
  Header,
  TITLE,
} from "@/registry/templates/architecture-studio/layout";
import { Model } from "@/registry/templates/architecture-studio/model";

/** The finished building under its drawing, split by a line you drag. */
const Compare = ({ project }: { project: Project }) => {
  const ref = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const seen = useInView(ref, { amount: 0.3, once: true });
  const drawn = useMotionValue(0);
  const built = useMotionValue(0);
  const split = useMotionValue(100);
  const [shown, setShown] = React.useState(100);
  useMotionValueEvent(split, "change", setShown);
  const left = useTransform(split, (value) => `${value}%`);
  const clipPath = useTransform(
    split,
    (value) => `inset(0% ${100 - value}% 0% 0%)`
  );

  React.useEffect(() => {
    if (!seen) {
      return;
    }
    const steps = [
      animate(drawn, 1, { duration: reduced ? 0 : 1.3 }),
      animate(split, 46, {
        delay: reduced ? 0 : 1,
        duration: reduced ? 0 : 1.3,
        ease: [0.6, 0, 0.2, 1],
      }),
    ];
    return () => {
      for (const step of steps) {
        step.stop();
      }
    };
  }, [drawn, reduced, seen, split]);

  return (
    <div
      ref={ref}
      className="focus-within:ring-ring/50 bg-muted relative w-full overflow-hidden focus-within:ring-[3px] md:h-[84svh] md:w-auto md:max-w-[68vw] md:shrink-0"
      style={{ aspectRatio: project.ratio }}
    >
      <img
        src={project.image}
        alt={project.alt}
        className="absolute inset-0 size-full object-cover"
      />
      <motion.div
        aria-hidden
        className="absolute inset-0 motion-reduce:hidden"
        style={{ clipPath }}
      >
        <Drawing src={project.image} alt="" drawn={drawn} built={built} />
      </motion.div>
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-[var(--pencil)] motion-reduce:hidden"
        style={{ left }}
      >
        <span className="absolute top-1/2 left-1/2 grid size-11 -translate-1/2 place-items-center rounded-full bg-[var(--pencil)] text-white shadow-lg">
          <MoveHorizontalIcon className="size-5" />
        </span>
      </motion.div>
      <input
        type="range"
        min={0}
        max={100}
        step={0.5}
        value={shown}
        onChange={(event) => {
          split.stop();
          split.set(event.currentTarget.valueAsNumber);
        }}
        aria-label="Drawing or finished building"
        aria-valuetext={`${Math.round(shown)}% drawing`}
        className="absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0 motion-reduce:hidden"
      />
    </div>
  );
};

const STEPS = [
  "It starts flat: a plan you can walk through with a finger.",
  "Then we stand it up and check it against the slope and the trees.",
  "Last, we take it apart, so everyone knows what they are building.",
];

/** Pinned while you scroll: the plan tips up, grows its walls and comes apart. */
const TakeApart = ({ project }: { project: Project }) => {
  const ref = React.useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    offset: ["start start", "end end"],
    target: ref,
  });
  const [at, setAt] = React.useState(0);
  useMotionValueEvent(scrollYProgress, "change", setAt);

  const part = (from: number, to: number) => {
    const value = Math.min(Math.max((at - from) / (to - from), 0), 1);
    return value * value * (3 - 2 * value);
  };
  const apart = part(0.62, 0.92);
  const step = [0.18, 0.6].filter((mark) => at >= mark).length;
  const reach = Math.max(
    ...project.blocks.map(({ depth, width, x, y }) => x + width + y + depth)
  );

  return (
    <section
      ref={ref}
      aria-labelledby="apart"
      className="relative mt-24 h-[340svh] md:mt-36"
    >
      <div className="sticky top-0 h-svh overflow-hidden bg-[#f4f5f1]">
        <div
          aria-hidden
          className="absolute inset-0 [background-image:linear-gradient(#142019_1px,transparent_1px),linear-gradient(90deg,#142019_1px,transparent_1px)] bg-[size:2.5rem_2.5rem] opacity-[0.06]"
        />
        <div className="absolute inset-0 grid place-items-center max-md:pb-16 md:pl-[24%]">
          <Model
            blocks={project.blocks}
            trees={project.trees}
            span={reach * 1.12}
            aspect={0.85}
            tilt={part(0.12, 0.38)}
            rise={part(0.24, 0.55)}
            apart={apart}
            numbered
            person
            className="h-auto w-[92%] max-md:scale-[0.8] md:max-h-[88svh] md:w-[62vw]"
          />
        </div>
        <div
          className={cn(
            "relative flex h-full flex-col justify-between py-8 md:max-w-[26rem] md:py-10",
            GUTTER
          )}
        >
          <div>
            <h2 id="apart" className={HEADING}>
              From plan to building
            </h2>
            <div className="grid pt-4 text-lg leading-snug">
              {STEPS.map((text, index) => (
                <p
                  key={text}
                  className={cn(
                    "col-start-1 row-start-1 max-w-[17rem] text-pretty transition-opacity duration-500",
                    step === index ? "opacity-100" : "opacity-0"
                  )}
                >
                  {text}
                </p>
              ))}
            </div>
          </div>
          <ol className="flex flex-col text-sm max-md:pb-14 md:text-base">
            {project.blocks.map(({ isNew, label }, index) => (
              <li
                key={label}
                className="flex items-center gap-3 border-t border-[#142019]/20 py-2.5"
                style={{
                  opacity: Math.min(Math.max(apart * 4 - index, 0), 1),
                  transform: `translateY(${(1 - Math.min(Math.max(apart * 4 - index, 0), 1)) * 12}px)`,
                }}
              >
                <span className="grid size-6 place-items-center rounded-full bg-[var(--pencil)] text-xs font-semibold text-white">
                  {index + 1}
                </span>
                {label}
                {isNew && (
                  <span className="ml-auto text-[var(--pencil)]">New</span>
                )}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
};

const ProjectPage = ({
  next,
  project,
}: {
  next: Project;
  project: Project;
}) => (
  <>
    <Header current="projects" />
    <main>
      <div className={cn("pt-14 md:pt-20", GUTTER)}>
        <h1 className={TITLE}>{project.name}</h1>
      </div>
      <div
        className={cn(
          "flex flex-col-reverse gap-8 pt-10 md:flex-row md:items-stretch md:justify-between md:gap-10",
          GUTTER
        )}
      >
        <div className="flex flex-1 flex-col justify-between gap-10">
          <p className="max-w-md text-xl leading-snug font-medium tracking-[-0.02em] text-pretty md:text-2xl">
            {project.story}
          </p>
          <dl className="max-w-md text-sm">
            {[
              { detail: project.detail, label: "What" },
              { detail: project.place, label: "Where" },
              { detail: project.year, label: "Finished" },
              { detail: project.width, label: "Front" },
              { detail: project.material, label: "Made of" },
            ].map(({ detail, label }) => (
              <div
                key={label}
                className="flex justify-between gap-6 border-t py-2.5 last:border-b"
              >
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-right tabular-nums">{detail}</dd>
              </div>
            ))}
          </dl>
        </div>
        <Compare project={project} />
      </div>
      <TakeApart project={project} />
    </main>
    <Footer
      action="Next project"
      page={`projects/${next.id}`}
      title={next.name}
    />
  </>
);

/** One project, by its `id` in `PROJECTS`. Renders nothing for an unknown id, so send those to your 404 page. */
export const ArchitectureProject = ({ id }: { id: string }) => {
  const index = PROJECTS.findIndex((project) => project.id === id);
  if (index === -1) {
    return null;
  }
  return (
    <ProjectPage
      key={id}
      project={PROJECTS[index]}
      next={PROJECTS[(index + 1) % PROJECTS.length]}
    />
  );
};
