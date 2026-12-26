"use client";

import { cn } from "@/lib/utils";
import { Crossword } from "@/registry/templates/front-page/crossword";
import { PAPER, RESULTS } from "@/registry/templates/front-page/data";
import { Halftone } from "@/registry/templates/front-page/halftone";
import { Footer, GUTTER, Header } from "@/registry/templates/front-page/layout";
import {
  Copy,
  HEADLINE,
  KICKER,
  Rules,
} from "@/registry/templates/front-page/type";

const STORY = [
  "The shop belonged to my grandmother. She printed wedding invitations, election posters and, once, both for the same couple. My job was to sort the metal letters back into their drawers, so I read type in the press, upside down and backwards, before I could read a book.",
  "I left at eighteen to work in proper studios, the kind with a coffee machine that needs training. I was there for ten years. I learned a great deal, mostly in meetings, and noticed that the best ideas tended to arrive on the train home.",
  "When the shop closed I bought her table back. It's solid oak, it took four people to carry and it seats exactly two. That settled the business plan. I take one client at a time and we sit across from each other until it's finished.",
  "It's slower on paper. In practice we finish sooner, because nobody is waiting for anybody. You see every sketch, including the bad ones, and you're allowed to point at them.",
  "I draw everything by hand first. If a logo doesn't work in pencil, colour won't save it. If a name can't be shouted across a street, it isn't finished. Those are the only two rules, and my grandmother wrote both of them.",
];

export const PaperAbout = () => (
  <>
    <Header current="about" />
    <main className={GUTTER}>
      <article className="pt-5">
        <p className={cn(KICKER, "text-center")}>In my own words</p>
        <h1
          className={cn(
            HEADLINE,
            "pt-1 pb-5 text-center text-[clamp(2.75rem,8vw,8.5rem)]"
          )}
        >
          I learned to read{" "}
          <span className="inline-block rotate-180">upside down</span>
        </h1>
        <div className="border-foreground grid gap-x-5 gap-y-6 border-t pt-5 lg:grid-cols-[1.25fr_2fr]">
          <figure className="flex flex-col gap-1.5">
            <Halftone
              src="/images/stories/street.webp"
              alt={`${PAPER.designer} laughing in front of a blue wall`}
              className="aspect-square"
            />
            <figcaption className="text-base leading-tight">
              {PAPER.designer}, told to look serious.
            </figcaption>
          </figure>
          <Copy
            opening
            text={STORY}
            className="text-lg sm:columns-2 xl:columns-3"
          />
        </div>
      </article>
      <section aria-labelledby="crossword" className="pt-12 md:pt-16">
        <Rules />
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2 pt-4 pb-5">
          <h2 id="crossword" className={cn(HEADLINE, "text-4xl md:text-6xl")}>
            Coffee break
          </h2>
          <p>Six words about the job. Pick a clue and start typing.</p>
        </div>
        <Crossword />
      </section>
      <section aria-labelledby="results" className="pt-12 md:pt-16">
        <Rules />
        <h2
          id="results"
          className={cn(HEADLINE, "pt-4 pb-4 text-4xl md:text-6xl")}
        >
          Weekend results
        </h2>
        <table className="border-foreground w-full border-t text-left text-lg leading-tight md:text-xl">
          <thead>
            <tr className="border-foreground border-b text-base">
              <th className="py-1.5 font-semibold">Client</th>
              <th className="py-1.5 font-semibold">Prize</th>
              <th className="py-1.5 text-right font-semibold">Year</th>
            </tr>
          </thead>
          <tbody>
            {RESULTS.map(({ client, prize, year }) => (
              <tr key={client} className="border-[var(--border)] border-b">
                <td className="py-2.5 pr-3 font-semibold">{client}</td>
                <td className="py-2.5 pr-3">{prize}</td>
                <td className="py-2.5 text-right">{year}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
    <Footer
      action="Place an ad"
      page="contact"
      title="Finished the puzzle? Let's talk"
    />
  </>
);
