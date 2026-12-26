"use client";

import { cn } from "@/lib/utils";
import { PAGES, STORIES } from "@/registry/templates/front-page/data";
import { Halftone } from "@/registry/templates/front-page/halftone";
import {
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

/** How each story sits on the page: its place, photo, headline and columns. */
const PLACES = [
  {
    columns: "sm:columns-2 xl:columns-3",
    cut: "motion-safe:hover:-rotate-[1.2deg]",
    headline: "text-4xl md:text-6xl",
    photo: "aspect-[1.9]",
    place: "md:col-span-8",
  },
  {
    columns: "",
    cut: "motion-safe:hover:rotate-[1.6deg]",
    headline: "text-4xl",
    photo: "aspect-[1.25]",
    place: "md:col-span-4",
  },
  {
    columns: "",
    cut: "motion-safe:hover:rotate-[1.4deg]",
    headline: "text-3xl",
    photo: "aspect-[1.35]",
    place: "md:col-span-4",
  },
  {
    columns: "",
    cut: "motion-safe:hover:-rotate-[1.6deg]",
    headline: "text-3xl",
    photo: "aspect-[1.35]",
    place: "md:col-span-4",
  },
  {
    columns: "",
    cut: "motion-safe:hover:rotate-[1.2deg]",
    headline: "text-3xl",
    photo: "aspect-[1.35]",
    place: "md:col-span-4",
  },
];

export const PaperWork = () => (
  <>
    <Header current="work" />
    <main className={GUTTER}>
      <h1
        className={cn(
          HEADLINE,
          "py-5 text-center text-[clamp(2.75rem,8vw,8.5rem)]"
        )}
      >
        Five clients, five stories
      </h1>
      <Rules flip />
      <ul className="border-foreground mt-5 grid gap-px border border-[var(--border)] bg-[var(--border)] md:grid-cols-12">
        {STORIES.map((story, index) => {
          const { columns, cut, headline, photo, place } = PLACES[index];
          return (
            <li key={story.id} className={cn("relative bg-[#2a2825]", place)}>
              <PaperLink
                page={`work/${story.id}`}
                className={cn(
                  "group bg-background relative flex h-full flex-col gap-3 [background-image:var(--grain)] p-4 outline-2 -outline-offset-8 outline-transparent transition-[rotate,scale,outline-color,box-shadow] duration-300 outline-dashed hover:z-10 hover:shadow-[0_18px_40px_-12px_rgb(0_0_0/0.6)] hover:outline-current focus-visible:z-10 focus-visible:outline-current motion-reduce:transition-none md:p-6",
                  "focus-visible:ring-[3px] focus-visible:ring-ring/60",
                  "motion-safe:hover:scale-[0.97] motion-safe:focus-visible:scale-[0.97]",
                  cut
                )}
              >
                <span className={KICKER}>
                  {story.client}, {story.year}
                </span>
                <span className={cn(HEADLINE, headline)}>{story.headline}</span>
                <Halftone
                  src={story.image}
                  alt={story.alt}
                  hover="parent"
                  className={photo}
                />
                <Copy
                  text={index ? story.body.slice(0, 2) : story.body}
                  className={columns}
                />
                <span className="mt-auto text-base italic">
                  Continued on page {PAGES.work + 1 + index}
                </span>
              </PaperLink>
            </li>
          );
        })}
      </ul>
    </main>
    <Footer
      action="Place an ad"
      page="contact"
      title="There's room for one more"
    />
  </>
);
