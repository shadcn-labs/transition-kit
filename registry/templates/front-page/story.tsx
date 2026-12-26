"use client";

import { cn } from "@/lib/utils";
import { PAGES, PAPER, STORIES } from "@/registry/templates/front-page/data";
import type { Story } from "@/registry/templates/front-page/data";
import { Fold } from "@/registry/templates/front-page/fold";
import {
  FOCUS,
  Footer,
  GUTTER,
  Header,
  PaperLink,
} from "@/registry/templates/front-page/layout";
import {
  Copy,
  HEADLINE,
  KICKER,
  Rules,
} from "@/registry/templates/front-page/type";

const Article = ({ story }: { story: Story }) => (
  <article className={cn("pt-8 md:pt-12", GUTTER)}>
    <p className={cn(KICKER, "text-center")}>{story.client}</p>
    <h1
      className={cn(
        HEADLINE,
        "mx-auto max-w-6xl pt-1 text-center text-[clamp(2.75rem,7vw,7.5rem)]"
      )}
    >
      {story.headline}
    </h1>
    <p className="mx-auto max-w-2xl pt-4 pb-6 text-center text-2xl leading-tight text-balance italic">
      {story.summary}
    </p>
    <Rules />
    <p className="flex flex-wrap justify-between gap-x-6 py-2 text-base leading-tight">
      <span>By {PAPER.designer}</span>
      <span>{story.work}</span>
      <span>{story.year}</span>
    </p>
    <div className="border-foreground grid gap-x-5 gap-y-10 border-t pt-5 md:grid-cols-[2.4fr_1fr]">
      <div className="md:border-r md:border-[var(--border)] md:pr-5">
        <Copy
          opening
          text={story.body}
          className="text-xl sm:columns-2 xl:columns-3"
        />
        <figure className="border-foreground mt-8 border-y py-6 text-center md:py-8">
          <blockquote
            className={cn(
              HEADLINE,
              "mx-auto max-w-3xl text-3xl font-medium italic md:text-5xl"
            )}
          >
            “{story.quote}”
          </blockquote>
          <figcaption className="pt-3">{story.source}</figcaption>
        </figure>
      </div>
      <aside>
        <h2 className={cn(HEADLINE, "text-3xl")}>The final score</h2>
        <dl className="border-foreground mt-3 border-t">
          {story.results.map(({ label, value }) => (
            <div
              key={label}
              className="flex items-baseline justify-between gap-4 border-b border-[var(--border)] py-3"
            >
              <dt className="leading-tight">{label}</dt>
              <dd className="text-2xl font-bold whitespace-nowrap">{value}</dd>
            </div>
          ))}
        </dl>
      </aside>
    </div>
  </article>
);

/** One project. `id` is a project from `data.ts`. */
export const PaperStory = ({ id }: { id: string }) => {
  const index = STORIES.findIndex((item) => item.id === id);
  const story = STORIES[index];
  if (!story) {
    return (
      <>
        <Header current="work" />
        <main className={cn("py-24 text-center", GUTTER)}>
          <h1 className={cn(HEADLINE, "text-6xl")}>
            Story pulled at press time
          </h1>
          <PaperLink page="work" className="mt-6 inline-block underline">
            See all work
          </PaperLink>
        </main>
      </>
    );
  }
  const next = STORIES[(index + 1) % STORIES.length];

  return (
    <>
      <Header current="work" />
      <main key={story.id}>
        <div className="pt-4">
          <Fold story={story} />
        </div>
        <Article story={story} />
        <section
          aria-labelledby="more"
          className={cn("pt-12 md:pt-16", GUTTER)}
        >
          <Rules />
          <h2 id="more" className={cn(HEADLINE, "pt-4 pb-4 text-3xl")}>
            Also in this edition
          </h2>
          <ul className="grid gap-x-5 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
            {STORIES.filter((item) => item !== story).map((item) => (
              <li
                key={item.id}
                className="border-[var(--border)] lg:not-last:border-r lg:not-last:pr-5"
              >
                <p className={KICKER}>{item.client}</p>
                <PaperLink
                  page={`work/${item.id}`}
                  className={cn(
                    HEADLINE,
                    "block pt-1 text-2xl transition-colors hover:text-[var(--spot)]",
                    FOCUS
                  )}
                >
                  {item.headline}
                </PaperLink>
                <p className="pt-2 leading-snug">{item.summary}</p>
                <p className="pt-1 text-base italic">
                  Page {PAGES.work + 1 + STORIES.indexOf(item)}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Footer
        action={`Turn to page ${PAGES.work + 1 + STORIES.indexOf(next)}`}
        page={`work/${next.id}`}
        title={next.headline}
      />
    </>
  );
};
