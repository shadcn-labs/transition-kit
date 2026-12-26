"use client";

import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import {
  BRIEFS,
  LEAD,
  NOTICES,
  PAGES,
  PAPER,
  RESULTS,
  STORIES,
} from "@/registry/templates/front-page/data";
import type { Story } from "@/registry/templates/front-page/data";
import { Halftone } from "@/registry/templates/front-page/halftone";
import {
  FOCUS,
  Footer,
  GUTTER,
  Header,
  PaperLink,
  usePaper,
} from "@/registry/templates/front-page/layout";
import {
  Copy,
  HEADLINE,
  KICKER,
  NAMEPLATE,
  Rules,
} from "@/registry/templates/front-page/type";

const [, SALTLINE, HUTTON, KINDLY, HUSH] = STORIES;

const pageOf = (story: Story) => PAGES.work + 1 + STORIES.indexOf(story);

/** The press rolls over the page and leaves it printed. Plain CSS, so it runs before React. */
const LANDING = `
@keyframes front-page-blank { from { clip-path: inset(0 0 0 0); } to { clip-path: inset(0 0 0 100%); } }
@keyframes front-page-drum { from { opacity: 1; translate: -100% 0; } to { opacity: 1; translate: 100vw 0; } }
@media (prefers-reduced-motion: no-preference) {
  .front-page-blank { animation: front-page-blank 1.3s 0.15s cubic-bezier(0.6, 0, 0.3, 1) backwards; }
  .front-page-drum { animation: front-page-drum 1.3s 0.15s cubic-bezier(0.6, 0, 0.3, 1) backwards; }
}`;

const DRUM =
  "bg-[linear-gradient(90deg,rgb(0_0_0/0.8),transparent_28%,rgb(255_255_255/0.28)_42%,transparent_60%,rgb(0_0_0/0.85)),linear-gradient(#3a383a,#3a383a)]";

const Column = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div
    className={cn(
      "border-[var(--border)] flex min-w-0 flex-col gap-4 md:not-last:border-r md:not-last:pr-5",
      className
    )}
    {...props}
  />
);

/** A story as it runs on the front page, continued further in. */
const Brief = ({
  photo,
  size = "text-3xl",
  story,
}: {
  /** Shape of the photo, such as `aspect-[1.4]`. Left out without it. */
  photo?: string;
  size?: string;
  story: Story;
}) => (
  <article className="flex flex-col gap-2.5">
    {photo && <Halftone src={story.image} alt={story.alt} className={photo} />}
    <p className={KICKER}>{story.client}</p>
    <h3 className={cn(HEADLINE, size)}>
      <PaperLink
        page={`work/${story.id}`}
        className={cn("transition-colors hover:text-[var(--spot)]", FOCUS)}
      >
        {story.headline}
      </PaperLink>
    </h3>
    <Copy text={story.body.slice(0, 2)} />
    <PaperLink
      page={`work/${story.id}`}
      className={cn(
        "self-end text-base italic underline-offset-4 hover:underline",
        FOCUS
      )}
    >
      {story.name}, continued on page {pageOf(story)}
    </PaperLink>
  </article>
);

const Rule = () => <hr className="border-foreground" />;

const Front = () => (
  <div
    className={cn(
      "grid gap-x-5 gap-y-8 pt-5 md:grid-cols-[1fr_2.25fr] lg:grid-cols-[1fr_2.35fr_1fr]",
      GUTTER
    )}
  >
    <Column className="max-md:order-2">
      <Brief story={HUSH} />
      <Rule />
      <Brief story={HUTTON} photo="aspect-[1.1]" size="text-2xl" />
      <Rule />
      {BRIEFS.slice(2).map(({ text, title }) => (
        <p key={title} className="text-base leading-snug">
          <b>{title}.</b> {text}
        </p>
      ))}
    </Column>
    <Column className="max-lg:border-r-0! max-lg:pr-0!">
      <h1
        className={cn(HEADLINE, "text-center text-[clamp(2.75rem,4.5vw,5rem)]")}
      >
        {LEAD.headline}
      </h1>
      <figure className="flex flex-col gap-1.5">
        <Halftone
          src="/images/stories/street.webp"
          alt={`${PAPER.designer} in a denim jacket and hood, laughing in front of a blue wall`}
          className="aspect-[1.25]"
        />
        <figcaption className="border-[var(--border)] border-b pb-1.5 text-base leading-tight">
          {LEAD.caption}
        </figcaption>
      </figure>
      <Copy opening text={LEAD.text} className="sm:columns-2 xl:columns-3" />
    </Column>
    <Column className="max-lg:col-span-full max-lg:grid max-lg:gap-5 max-lg:sm:grid-cols-2">
      <Brief story={KINDLY} photo="aspect-[1.2]" />
      <aside className="border-foreground flex flex-col items-center gap-2 border-4 border-double p-4 text-center">
        <p className={cn(HEADLINE, "text-3xl")}>Wanted: your next name</p>
        <p className="text-lg leading-snug">
          Logos, packaging, websites and signs over doors. Drawn by hand, one
          client at a time.
        </p>
        <PaperLink
          page="contact"
          className={cn(
            "bg-foreground text-background mt-1 px-4 py-1.5 font-semibold transition-colors hover:bg-[var(--spot)]",
            FOCUS
          )}
        >
          Place an ad
        </PaperLink>
      </aside>
      <section aria-label="In brief" className="flex flex-col gap-3">
        <h2
          className={cn(HEADLINE, "border-foreground border-b pb-1 text-2xl")}
        >
          In brief
        </h2>
        {BRIEFS.slice(0, 2).map(({ text, title }) => (
          <p key={title} className="text-base leading-snug">
            <b>{title}.</b> {text}
          </p>
        ))}
      </section>
    </Column>
  </div>
);

/** Under the fold: smaller stories, results and notices. */
const Below = () => (
  <div className={cn("pt-8", GUTTER)}>
    <Rules />
    <div className="grid gap-x-5 gap-y-8 pt-5 md:grid-cols-2 lg:grid-cols-[1.5fr_1.2fr_1.3fr]">
      <Column>
        <Brief story={SALTLINE} photo="aspect-[1.8]" />
      </Column>
      <Column className="md:max-lg:border-r-0! md:max-lg:pr-0!">
        <h2 className={cn(HEADLINE, "text-3xl")}>Weekend results</h2>
        <table className="border-foreground w-full border-t text-left leading-tight">
          <thead className="sr-only">
            <tr>
              <th>Client</th>
              <th>Prize</th>
            </tr>
          </thead>
          <tbody>
            {RESULTS.map(({ client, prize }) => (
              <tr key={client} className="border-[var(--border)] border-b">
                <td className="py-2 pr-3 font-semibold">{client}</td>
                <td className="py-2 text-right">{prize}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <h2 className={cn(HEADLINE, "pt-2 text-3xl")}>Coffee break</h2>
        <p className="leading-snug">
          Six words about the job. Nobody has finished it before their coffee
          went cold.
        </p>
        <PaperLink
          page="about"
          className={cn(
            "self-start italic underline-offset-4 hover:underline",
            FOCUS
          )}
        >
          Crossword, page {PAGES.about}
        </PaperLink>
      </Column>
      <Column className="md:max-lg:col-span-full">
        <h2 className={cn(HEADLINE, "text-3xl")}>Small ads</h2>
        <div className="border-foreground border-t pt-3 [column-gap:1.25rem] [column-rule:1px_solid_var(--border)] sm:columns-2">
          {NOTICES.slice(0, 6).map(({ text, title }) => (
            <p
              key={title}
              className="mb-3 break-inside-avoid text-base leading-snug"
            >
              <b>{title}.</b> {text}
            </p>
          ))}
        </div>
      </Column>
    </div>
  </div>
);

/** One front page on the press. Blank until it has passed the drum. */
const Sheet = ({ blank = false, story }: { blank?: boolean; story: Story }) => (
  <div className="border-[var(--border)] h-full w-[80vw] shrink-0 border-r border-dashed p-4 sm:w-[25rem] md:w-[30rem] md:p-6">
    {!blank && (
      <PaperLink
        page={`work/${story.id}`}
        className={cn("group flex h-full flex-col gap-2.5", FOCUS)}
      >
        <span className={cn(NAMEPLATE, "text-center text-3xl")}>
          {PAPER.name}
        </span>
        <Rules className="shrink-0" />
        <span
          className={cn(
            HEADLINE,
            "text-center text-3xl transition-colors group-hover:text-[var(--spot)] md:text-4xl"
          )}
        >
          {story.headline}
        </span>
        <Halftone
          src={story.image}
          alt={story.alt}
          hover="parent"
          className="min-h-32 flex-1"
        />
        <span className="line-clamp-6 columns-2 text-justify text-sm leading-[1.3] hyphens-auto [column-gap:1rem]">
          {story.body[0]}
        </span>
      </PaperLink>
    )}
  </div>
);

/** Paper runs through the press as you scroll and comes out printed. */
const PrintRun = () => {
  const section = React.useRef<HTMLElement>(null);
  const belt = React.useRef<HTMLDivElement>(null);
  const [length, setLength] = React.useState(0);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    offset: ["start start", "end end"],
    target: section,
  });
  const smooth = useSpring(scrollYProgress, { bounce: 0, duration: 0.35 });
  const progress = reduced ? scrollYProgress : smooth;
  /** The first sheet is already most of the way out. */
  const run = useTransform(
    progress,
    (value) =>
      (length / STORIES.length) * (0.92 + value * (STORIES.length - 0.92))
  );
  const x = useTransform(run, (value) => `calc(var(--drum) - ${value}px)`);
  const spin = useTransform(run, (value) => `${-value}px 0px`);

  React.useEffect(() => {
    const node = belt.current;
    if (!node) {
      return;
    }
    const observer = new ResizeObserver(() => setLength(node.scrollWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  /** Brings a sheet reached with the keyboard out of the press. */
  const onFocus = (event: React.FocusEvent<HTMLDivElement>) => {
    const sheet = event.target.closest<HTMLElement>("[data-sheet]");
    if (!section.current || !sheet || !event.target.matches(":focus-visible")) {
      return;
    }
    const end = (Number(sheet.dataset.sheet) + 0.08) / (STORIES.length - 0.92);
    const { height, top } = section.current.getBoundingClientRect();
    window.scrollTo({
      top: top + window.scrollY + end * (height - window.innerHeight),
    });
  };

  return (
    <section
      ref={section}
      aria-label="Latest work"
      className="relative mt-10 h-[420svh] [--drum:82vw] md:mt-14 md:[--drum:66vw]"
    >
      <div className="sticky top-0 flex h-svh flex-col overflow-hidden">
        <div
          className={cn(
            "flex items-end justify-between gap-6 pt-6 pb-4",
            GUTTER
          )}
        >
          <h2 className={cn(HEADLINE, "text-4xl md:text-6xl")}>
            Hot off the press
          </h2>
          <PaperLink
            page="work"
            className={cn(
              "text-xl whitespace-nowrap underline decoration-2 underline-offset-4",
              FOCUS
            )}
          >
            All work
          </PaperLink>
        </div>
        <div className="bg-foreground relative flex-1 overflow-hidden">
          <motion.div
            aria-hidden
            style={{ x }}
            className="text-foreground absolute inset-y-6 left-0 flex bg-[#efece2] md:inset-y-8"
          >
            {STORIES.map((story) => (
              <Sheet key={story.id} blank story={story} />
            ))}
            {STORIES.map((story) => (
              <Sheet key={`${story.id}-spare`} blank story={story} />
            ))}
          </motion.div>
          <div
            onFocus={onFocus}
            className="absolute inset-y-6 left-0 w-[var(--drum)] overflow-hidden md:inset-y-8"
          >
            <motion.div
              ref={belt}
              style={{ x }}
              className="bg-background absolute inset-y-0 left-0 flex [background-image:var(--grain)]"
            >
              {STORIES.map((story, index) => (
                <div key={story.id} data-sheet={index} className="h-full">
                  <Sheet story={story} />
                </div>
              ))}
            </motion.div>
          </div>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-[var(--drum)] w-16 -translate-x-1/2 overflow-hidden bg-[#3a383a] shadow-[0_0_50px_10px_rgb(0_0_0/0.45)] md:w-24"
          >
            <motion.div
              style={{ backgroundPosition: spin }}
              className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0_14px,rgb(255_255_255/0.09)_14px_16px)]"
            />
            <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(0_0_0/0.8),transparent_28%,rgb(255_255_255/0.28)_42%,transparent_60%,rgb(0_0_0/0.85))]" />
          </div>
        </div>
      </div>
    </section>
  );
};

export const PaperHome = () => {
  const { opening } = usePaper();
  const [first] = React.useState(opening);

  return (
    <>
      <style href="front-page-landing" precedence="default">
        {LANDING}
      </style>
      {first && (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-20 overflow-hidden"
        >
          <div className="front-page-blank absolute inset-0 bg-[#efece2] [clip-path:inset(0_0_0_100%)]" />
          <div
            className={cn(
              "front-page-drum absolute inset-y-0 left-0 w-24 opacity-0 shadow-[0_0_50px_10px_rgb(0_0_0/0.35)]",
              DRUM
            )}
          />
        </div>
      )}
      <Header front />
      <main>
        <Front />
        <PrintRun />
        <Below />
      </main>
      <Footer
        action="Place an ad"
        page="contact"
        title="Something to announce?"
      />
    </>
  );
};
